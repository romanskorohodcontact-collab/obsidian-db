import { Notice, TFile } from "obsidian";
import { useEffect, useMemo, useState } from "react";

import type TodoHubPlugin from "../main";
import { ConfirmModal } from "../modals/ConfirmModal";
import { TaskModal } from "../modals/TaskModal";
import type { BlockMode, Task } from "../types";
import { parseBlockConfig } from "../utils/blockConfig";
import { noteNameFromPath } from "../utils/path";
import { TaskRow } from "./TaskRow";
import { useStoreData } from "./useStore";

interface TodoBlockProps {
  plugin: TodoHubPlugin;
  mode: BlockMode;
  sourcePath: string;
  source: string;
}

export function TodoBlock({
  plugin,
  mode,
  sourcePath,
  source,
}: TodoBlockProps) {
  const data = useStoreData(plugin.store);
  const config = useMemo(() => parseBlockConfig(source), [source]);

  const noteName = useMemo(() => {
    if (!sourcePath) {
      return "Без заметки";
    }

    const file = plugin.app.vault.getAbstractFileByPath(sourcePath);
    return file instanceof TFile ? file.basename : noteNameFromPath(sourcePath);
  }, [plugin, sourcePath]);

  const showCompleted =
    config.showCompleted ?? data.settings.showCompleted;

  const [, setTimeTick] = useState(0);

  useEffect(() => {
    if (mode === "local" && sourcePath) {
      plugin.store.ensureListForNote(sourcePath, noteName);
    }
  }, [mode, sourcePath, noteName, plugin.store]);

  const localList =
    mode === "local"
      ? Object.values(data.lists).find((list) => list.notePath === sourcePath)
      : undefined;

  const localTasks = localList
    ? plugin.store.getTasksForList(localList.id)
    : [];
  const allTasks = mode === "global" ? plugin.store.getAllTasks() : [];
  const tasks = mode === "local" ? localTasks : allTasks;
  const hasCountdown = tasks.some(
    (task) => Boolean(task.dueDate) && !task.completed,
  );

  useEffect(() => {
    if (!hasCountdown) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeTick((value) => value + 1);
    }, 3_600_000);

    return () => window.clearInterval(timer);
  }, [hasCountdown]);

  const visibleTasks = tasks.filter(
    (task) => showCompleted || !task.completed,
  );

  const groups =
    mode === "global"
      ? plugin.store
        .getGroupedTasks()
        .map((group) => ({
          ...group,
          tasks: group.tasks.filter(
            (task) => showCompleted || !task.completed,
          ),
        }))
        .filter((group) => group.tasks.length > 0)
      : [];

  const totalCount = tasks.length;
  const visibleCount = visibleTasks.length;
  const countText =
    totalCount === 0
      ? "Нет задач"
      : showCompleted
        ? `Задач: ${totalCount}`
        : `Показано: ${visibleCount} из ${totalCount}`;
  const emptyText =
    totalCount > 0 && visibleCount === 0
      ? "Все задачи выполнены или скрыты."
      : "Задач пока нет. Создайте первую задачу.";

  const handleCreate = () => {
    if (!sourcePath) {
      new Notice("Не удалось определить заметку для задачи.");
      return;
    }

    new TaskModal(plugin.app, plugin.store, {
      notePath: sourcePath,
      noteName,
    }).open();
  };

  const handleToggle = (task: Task) => {
    plugin.store.toggleTask(task.id);
  };

  const handleEdit = (task: Task) => {
    new TaskModal(plugin.app, plugin.store, {
      notePath: task.notePath,
      noteName: task.noteName,
      task,
    }).open();
  };

  const handleDelete = (task: Task) => {
    const remove = () => plugin.store.deleteTask(task.id);

    if (data.settings.confirmDelete) {
      new ConfirmModal(
        plugin.app,
        `Удалить задачу «${task.text}»?`,
        remove,
      ).open();
      return;
    }

    remove();
  };

  return (
    <div className="todo-hub-block">
      <div className="todo-hub-header">
        <div className="todo-hub-heading">
          <div className="todo-hub-title">
            {config.title || (mode === "local" ? noteName : "Все задачи")}
          </div>
          <div className="todo-hub-count">{countText}</div>
        </div>

        <div className="todo-hub-header-actions">
          <button
            type="button"
            className="mod-cta todo-hub-create-button"
            onClick={handleCreate}
          >
            + Создать задачу
          </button>
        </div>
      </div>

      {mode === "local" ? (
        visibleTasks.length === 0 ? (
          <div className="todo-hub-empty">{emptyText}</div>
        ) : (
          <div className="todo-hub-tasks">
            {visibleTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )
      ) : groups.length === 0 ? (
        <div className="todo-hub-empty">{emptyText}</div>
      ) : (
        groups.map((group) => {
          const noteExists = Boolean(
            plugin.app.vault.getAbstractFileByPath(group.notePath),
          );

          return (
            <div
              className="todo-hub-group"
              key={group.notePath || "__missing__"}
            >
              <div className="todo-hub-group-header">
                {noteExists ? (
                  <span
                    className="todo-hub-group-title"
                    role="link"
                    tabIndex={0}
                    onClick={() => plugin.openNote(group.notePath)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        plugin.openNote(group.notePath);
                      }
                    }}
                  >
                    {group.noteName}
                  </span>
                ) : (
                  <span className="todo-hub-group-title is-missing">
                    {group.noteName} (не найдена)
                  </span>
                )}
                <span className="todo-hub-count">{group.tasks.length}</span>
              </div>

              <div className="todo-hub-tasks">
                {group.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onToggle={handleToggle}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
