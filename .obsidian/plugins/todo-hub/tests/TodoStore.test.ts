import { describe, expect, it, vi } from "vitest";

import { createEmptyData, normalizeData } from "../src/store/storage";
import { TodoStore } from "../src/store/TodoStore";
import type { PluginData } from "../src/types";

function createStore(save = vi.fn(async (_data: PluginData) => {})) {
  const store = new TodoStore(createEmptyData(), save);
  return { store, save };
}

describe("TodoStore", () => {
  it("creates a note list and adds a task", () => {
    const { store } = createStore();

    const task = store.addTask({
      text: "  Первая задача  ",
      description: "  Подробности  ",
      notePath: "Страница 1.md",
      noteName: "Страница 1",
      dueDate: "2026-01-01",
      priority: "high",
    });

    const list = store.getListByNotePath("Страница 1.md");

    expect(task.text).toBe("Первая задача");
    expect(task.description).toBe("Подробности");
    expect(task.priority).toBe("high");
    expect(list).toBeDefined();
    expect(list?.taskIds).toContain(task.id);
    expect(store.getTasksForList(list!.id)).toHaveLength(1);
  });

  it("toggles, updates and deletes a task", () => {
    const { store } = createStore();
    const task = store.addTask({
      text: "Задача",
      notePath: "Заметка.md",
      noteName: "Заметка",
    });

    store.toggleTask(task.id);
    expect(store.getTask(task.id)?.completed).toBe(true);

    store.updateTask(task.id, {
      text: "Обновлённая задача",
      description: "Новое описание",
      dueDate: "2026-02-02",
      priority: "low",
    });

    const updated = store.getTask(task.id);
    expect(updated?.text).toBe("Обновлённая задача");
    expect(updated?.description).toBe("Новое описание");
    expect(updated?.dueDate).toBe("2026-02-02");
    expect(updated?.priority).toBe("low");

    expect(store.deleteTask(task.id)).toBe(true);
    expect(store.getTask(task.id)).toBeUndefined();

    const list = store.getListByNotePath("Заметка.md");
    expect(list?.taskIds).toHaveLength(0);
  });

  it("clears optional fields", () => {
    const { store } = createStore();
    const task = store.addTask({
      text: "Задача",
      notePath: "Заметка.md",
      noteName: "Заметка",
      dueDate: "2026-02-02",
      priority: "high",
    });

    store.updateTask(task.id, { dueDate: "", priority: null });

    const updated = store.getTask(task.id);
    expect(updated?.dueDate).toBeUndefined();
    expect(updated?.priority).toBeUndefined();
  });

  it("groups tasks by note and sorts note names", () => {
    const { store } = createStore();

    store.addTask({
      text: "Вторая",
      notePath: "Б.md",
      noteName: "Б",
    });
    store.addTask({
      text: "Первая",
      notePath: "А.md",
      noteName: "А",
    });

    const groups = store.getGroupedTasks();

    expect(groups.map((group) => group.noteName)).toEqual(["А", "Б"]);
    expect(groups[0].tasks[0].text).toBe("Первая");
  });

  it("moves lists and tasks when a note is renamed", () => {
    const { store } = createStore();
    const task = store.addTask({
      text: "Задача",
      notePath: "Старая.md",
      noteName: "Старая",
    });

    store.renameNote("Старая.md", "Новая.md", "Новая");

    expect(store.getListByNotePath("Старая.md")).toBeUndefined();
    expect(store.getListByNotePath("Новая.md")).toBeDefined();
    expect(store.getTask(task.id)?.notePath).toBe("Новая.md");
    expect(store.getTask(task.id)?.noteName).toBe("Новая");
  });

  it("flushes pending changes to the save handler", async () => {
    const { store, save } = createStore();

    store.addTask({
      text: "Задача",
      notePath: "Заметка.md",
      noteName: "Заметка",
    });

    await store.flush();

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][0].tasks).toBeDefined();
  });
});

describe("normalizeData", () => {
  it("repairs tasks whose list is missing", () => {
    const data = normalizeData({
      version: 1,
      settings: { showCompleted: false },
      lists: {},
      tasks: {
        task_1: {
          id: "task_1",
          listId: "missing",
          text: "Задача",
          completed: false,
          notePath: "Заметка.md",
          noteName: "Заметка",
          order: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
    });

    const lists = Object.values(data.lists);

    expect(lists).toHaveLength(1);
    expect(data.tasks.task_1.listId).toBe(lists[0].id);
    expect(lists[0].taskIds).toContain("task_1");
    expect(data.settings.showCompleted).toBe(false);
  });

  it("returns empty data for invalid input", () => {
    const data = normalizeData("not an object");

    expect(data.lists).toEqual({});
    expect(data.tasks).toEqual({});
    expect(data.settings.showCompleted).toBe(true);
  });
});
