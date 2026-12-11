import { PRIORITY_ORDER } from "../constants";
import type {
  PluginData,
  SortMode,
  Task,
  TaskGroup,
  TaskInput,
  TaskPatch,
  TodoList,
  TodoSettings,
} from "../types";
import { createId } from "../utils/id";
import { noteNameFromPath } from "../utils/path";

type SaveHandler = (data: PluginData) => Promise<void>;

export class TodoStore {
  private data: PluginData;
  private listeners = new Set<() => void>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private saveChain: Promise<void> = Promise.resolve();

  constructor(
    initialData: PluginData,
    private readonly saveHandler: SaveHandler,
  ) {
    this.data = initialData;
  }

  getSnapshot = (): PluginData => this.data;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch (error) {
        console.error("[Todo Hub] Не удалось обновить представление", error);
      }
    }

    this.scheduleSave();
  }

  private scheduleSave(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }

    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.saveNow();
    }, 200);
  }

  private saveNow(): Promise<void> {
    this.saveChain = this.saveChain
      .then(() => this.saveHandler(this.data))
      .catch((error) => {
        console.error("[Todo Hub] Не удалось сохранить данные", error);
      });

    return this.saveChain;
  }

  async flush(): Promise<void> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }

    await this.saveNow();
  }

  destroy(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }

    this.listeners.clear();
  }

  getSettings(): TodoSettings {
    return this.data.settings;
  }

  updateSettings(patch: Partial<TodoSettings>): void {
    this.data = {
      ...this.data,
      settings: { ...this.data.settings, ...patch },
    };
    this.emit();
  }

  getList(listId: string): TodoList | undefined {
    return this.data.lists[listId];
  }

  getListByNotePath(notePath: string): TodoList | undefined {
    return Object.values(this.data.lists).find(
      (list) => list.notePath === notePath,
    );
  }

  ensureListForNote(notePath: string, noteName: string): TodoList {
    const existing = this.getListByNotePath(notePath);

    if (existing) {
      if (existing.noteName !== noteName) {
        const updated: TodoList = {
          ...existing,
          noteName,
          updatedAt: Date.now(),
        };
        this.data = {
          ...this.data,
          lists: { ...this.data.lists, [existing.id]: updated },
        };
        this.emit();
        return updated;
      }

      return existing;
    }

    const now = Date.now();
    const list: TodoList = {
      id: createId("list"),
      notePath,
      noteName,
      taskIds: [],
      createdAt: now,
      updatedAt: now,
    };

    this.data = {
      ...this.data,
      lists: { ...this.data.lists, [list.id]: list },
    };
    this.emit();
    return list;
  }

  addTask(input: TaskInput): Task {
    const list =
      input.listId && this.data.lists[input.listId]
        ? this.data.lists[input.listId]
        : this.ensureListForNote(input.notePath, input.noteName);

    const now = Date.now();
    const order =
      list.taskIds.reduce(
        (max, taskId) => Math.max(max, this.data.tasks[taskId]?.order ?? 0),
        0,
      ) + 1;

    const task: Task = {
      id: createId("task"),
      listId: list.id,
      text: input.text.trim(),
      description: input.description?.trim() || undefined,
      completed: false,
      notePath: list.notePath,
      noteName: list.noteName,
      dueDate: input.dueDate || undefined,
      priority: input.priority,
      order,
      createdAt: now,
      updatedAt: now,
    };

    const updatedList: TodoList = {
      ...list,
      taskIds: [...list.taskIds, task.id],
      updatedAt: now,
    };

    this.data = {
      ...this.data,
      tasks: { ...this.data.tasks, [task.id]: task },
      lists: { ...this.data.lists, [list.id]: updatedList },
    };
    this.emit();
    return task;
  }

  updateTask(taskId: string, patch: TaskPatch): Task | undefined {
    const task = this.data.tasks[taskId];
    if (!task) {
      return undefined;
    }

    const now = Date.now();
    const updated: Task = {
      ...task,
      ...patch,
      text: patch.text !== undefined ? patch.text.trim() : task.text,
      description:
        patch.description !== undefined
          ? patch.description.trim() || undefined
          : task.description,
      dueDate:
        patch.dueDate !== undefined
          ? patch.dueDate || undefined
          : task.dueDate,
      priority:
        patch.priority !== undefined
          ? patch.priority || undefined
          : task.priority,
      updatedAt: now,
    };

    const list = this.data.lists[task.listId];
    const lists = list
      ? {
          ...this.data.lists,
          [list.id]: { ...list, updatedAt: now },
        }
      : this.data.lists;

    this.data = {
      ...this.data,
      tasks: { ...this.data.tasks, [taskId]: updated },
      lists,
    };
    this.emit();
    return updated;
  }

  toggleTask(taskId: string): Task | undefined {
    const task = this.data.tasks[taskId];
    if (!task) {
      return undefined;
    }

    return this.updateTask(taskId, { completed: !task.completed });
  }

  deleteTask(taskId: string): boolean {
    const task = this.data.tasks[taskId];
    if (!task) {
      return false;
    }

    const tasks = { ...this.data.tasks };
    delete tasks[taskId];

    const lists = { ...this.data.lists };
    const list = lists[task.listId];

    if (list) {
      lists[list.id] = {
        ...list,
        taskIds: list.taskIds.filter((id) => id !== taskId),
        updatedAt: Date.now(),
      };
    }

    this.data = { ...this.data, tasks, lists };
    this.emit();
    return true;
  }

  renameNote(oldPath: string, newPath: string, newName: string): void {
    if (oldPath === newPath && !newName) {
      return;
    }

    let changed = false;
    const lists: Record<string, TodoList> = {};

    for (const [id, list] of Object.entries(this.data.lists)) {
      if (list.notePath === oldPath) {
        lists[id] = {
          ...list,
          notePath: newPath,
          noteName: newName,
          updatedAt: Date.now(),
        };
        changed = true;
      } else {
        lists[id] = list;
      }
    }

    const tasks: Record<string, Task> = {};

    for (const [id, task] of Object.entries(this.data.tasks)) {
      if (task.notePath === oldPath) {
        tasks[id] = {
          ...task,
          notePath: newPath,
          noteName: newName,
          updatedAt: Date.now(),
        };
        changed = true;
      } else {
        tasks[id] = task;
      }
    }

    if (!changed) {
      return;
    }

    this.data = { ...this.data, lists, tasks };
    this.emit();
  }

  getTask(taskId: string): Task | undefined {
    return this.data.tasks[taskId];
  }

  getTasksForList(listId: string): Task[] {
    const list = this.data.lists[listId];
    if (!list) {
      return [];
    }

    return this.sortTasks(
      list.taskIds
        .map((taskId) => this.data.tasks[taskId])
        .filter((task): task is Task => Boolean(task)),
    );
  }

  getAllTasks(): Task[] {
    return this.sortTasks(Object.values(this.data.tasks));
  }

  getGroupedTasks(): TaskGroup[] {
    const groups = new Map<string, TaskGroup>();

    for (const task of Object.values(this.data.tasks)) {
      let group = groups.get(task.notePath);

      if (!group) {
        group = {
          notePath: task.notePath,
          noteName: task.noteName || noteNameFromPath(task.notePath),
          tasks: [],
        };
        groups.set(task.notePath, group);
      }

      group.tasks.push(task);
    }

    const result = Array.from(groups.values());

    for (const group of result) {
      group.tasks = this.sortTasks(group.tasks);
    }

    result.sort((a, b) => a.noteName.localeCompare(b.noteName, "ru"));
    return result;
  }

  getListCount(listId: string): number {
    return this.data.lists[listId]?.taskIds.length ?? 0;
  }

  private sortTasks(tasks: Task[]): Task[] {
    const mode: SortMode = this.data.settings.sortMode;
    const sorted = [...tasks];

    sorted.sort((a, b) => {
      if (mode === "created") {
        return b.createdAt - a.createdAt;
      }

      if (mode === "due") {
        const aDue = a.dueDate ?? "9999-12-31";
        const bDue = b.dueDate ?? "9999-12-31";
        const diff = aDue.localeCompare(bDue);
        return diff !== 0 ? diff : a.order - b.order;
      }

      if (mode === "priority") {
        const aPriority = a.priority ? PRIORITY_ORDER[a.priority] : 99;
        const bPriority = b.priority ? PRIORITY_ORDER[b.priority] : 99;
        const diff = aPriority - bPriority;
        return diff !== 0 ? diff : a.order - b.order;
      }

      return a.order - b.order || a.createdAt - b.createdAt;
    });

    return sorted;
  }
}
