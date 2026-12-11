import { DATA_VERSION } from "../constants";
import type {
  PluginData,
  Priority,
  SortMode,
  Task,
  TodoList,
  TodoSettings,
} from "../types";
import { createId } from "../utils/id";
import { noteNameFromPath } from "../utils/path";

export const DEFAULT_SETTINGS: TodoSettings = {
  showCompleted: true,
  confirmDelete: true,
  sortMode: "manual",
};

export function createEmptyData(): PluginData {
  return {
    version: DATA_VERSION,
    lists: {},
    tasks: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function normalizePriority(value: unknown): Priority | undefined {
  return value === "low" || value === "medium" || value === "high"
    ? value
    : undefined;
}

function normalizeSortMode(value: unknown): SortMode {
  return value === "manual" ||
    value === "created" ||
    value === "due" ||
    value === "priority"
    ? value
    : DEFAULT_SETTINGS.sortMode;
}

function normalizeSettings(value: unknown): TodoSettings {
  if (!isRecord(value)) {
    return { ...DEFAULT_SETTINGS };
  }

  return {
    showCompleted: asBoolean(
      value.showCompleted,
      DEFAULT_SETTINGS.showCompleted,
    ),
    confirmDelete: asBoolean(
      value.confirmDelete,
      DEFAULT_SETTINGS.confirmDelete,
    ),
    sortMode: normalizeSortMode(value.sortMode),
  };
}

export function normalizeData(raw: unknown): PluginData {
  const data = createEmptyData();

  if (!isRecord(raw)) {
    return data;
  }

  data.settings = normalizeSettings(raw.settings);

  if (isRecord(raw.lists)) {
    for (const [key, value] of Object.entries(raw.lists)) {
      if (!isRecord(value)) {
        continue;
      }

      const notePath = asString(value.notePath);
      if (!notePath) {
        continue;
      }

      const listId = asString(value.id, key);
      const taskIds = Array.isArray(value.taskIds)
        ? value.taskIds.filter((id): id is string => typeof id === "string")
        : [];

      data.lists[listId] = {
        id: listId,
        notePath,
        noteName: asString(value.noteName, noteNameFromPath(notePath)),
        title: typeof value.title === "string" ? value.title : undefined,
        taskIds,
        createdAt: asNumber(value.createdAt, Date.now()),
        updatedAt: asNumber(value.updatedAt, Date.now()),
      };
    }
  }

  if (isRecord(raw.tasks)) {
    for (const [key, value] of Object.entries(raw.tasks)) {
      if (!isRecord(value)) {
        continue;
      }

      const text = asString(value.text).trim();
      if (!text) {
        continue;
      }

      const notePath = asString(value.notePath);
      const taskId = asString(value.id, key);

      const description = asString(value.description).trim();

      data.tasks[taskId] = {
        id: taskId,
        listId: asString(value.listId),
        text,
        description: description || undefined,
        completed: asBoolean(value.completed),
        notePath,
        noteName: asString(value.noteName, noteNameFromPath(notePath)),
        dueDate:
          typeof value.dueDate === "string" && value.dueDate
            ? value.dueDate
            : undefined,
        priority: normalizePriority(value.priority),
        order: asNumber(value.order, 0),
        createdAt: asNumber(value.createdAt, Date.now()),
        updatedAt: asNumber(value.updatedAt, Date.now()),
      };
    }
  }

  repairRelationships(data);
  return data;
}

function repairRelationships(data: PluginData): void {
  const lists = Object.values(data.lists);

  for (const task of Object.values(data.tasks)) {
    let list = task.listId ? data.lists[task.listId] : undefined;

    if (!list) {
      list = lists.find((candidate) => candidate.notePath === task.notePath);
    }

    if (!list) {
      const now = Date.now();
      const listId = createId("list");
      list = {
        id: listId,
        notePath: task.notePath,
        noteName: task.noteName || noteNameFromPath(task.notePath),
        taskIds: [],
        createdAt: now,
        updatedAt: now,
      };
      data.lists[listId] = list;
      lists.push(list);
    }

    task.listId = list.id;

    if (!list.taskIds.includes(task.id)) {
      list.taskIds.push(task.id);
    }
  }

  for (const list of Object.values(data.lists)) {
    list.taskIds = list.taskIds.filter(
      (taskId) => data.tasks[taskId]?.listId === list.id,
    );
  }
}

export function isTodoList(value: unknown): value is TodoList {
  return isRecord(value) && typeof value.id === "string";
}

export function isTask(value: unknown): value is Task {
  return isRecord(value) && typeof value.id === "string";
}
