import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import type { TodoStore } from "../store/TodoStore";
import type { Priority, Task } from "../types";

interface TaskFormProps {
  store: TodoStore;
  notePath: string;
  noteName: string;
  task?: Task;
  onClose: () => void;
}

export function TaskForm({
  store,
  notePath,
  noteName,
  task,
  onClose,
}: TaskFormProps) {
  const [text, setText] = useState(task?.text ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [priority, setPriority] = useState<Priority | "">(
    task?.priority ?? "",
  );
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = text.trim();

    if (!trimmed) {
      setError("Введите текст задачи.");
      return;
    }

    if (task) {
      store.updateTask(task.id, {
        text: trimmed,
        description,
        dueDate,
        priority: priority || null,
      });
    } else {
      store.addTask({
        text: trimmed,
        description: description.trim() || undefined,
        notePath,
        noteName,
        dueDate: dueDate || undefined,
        priority: priority || undefined,
      });
    }

    onClose();
  };

  return (
    <form className="todo-hub-modal" onSubmit={handleSubmit}>
      <div className="todo-hub-note-context">
        Заметка: {task?.noteName || noteName}
      </div>

      <div className="todo-hub-field">
        <label htmlFor="todo-hub-task-text">Текст задачи</label>
        <textarea
          id="todo-hub-task-text"
          ref={textareaRef}
          rows={3}
          value={text}
          placeholder="Что нужно сделать?"
          onChange={(event) => {
            setText(event.target.value);
            if (error) {
              setError("");
            }
          }}
        />
        {error && <div className="todo-hub-error">{error}</div>}
      </div>

      <div className="todo-hub-field">
        <label htmlFor="todo-hub-task-description">
          Описание (необязательно)
        </label>
        <textarea
          id="todo-hub-task-description"
          rows={2}
          value={description}
          placeholder="Детали, заметки, ссылки..."
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>

      <div className="todo-hub-field">
        <label htmlFor="todo-hub-task-due">Срок</label>
        <input
          id="todo-hub-task-due"
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
        />
      </div>

      <div className="todo-hub-field">
        <label htmlFor="todo-hub-task-priority">Приоритет</label>
        <select
          id="todo-hub-task-priority"
          value={priority}
          onChange={(event) =>
            setPriority(event.target.value as Priority | "")
          }
        >
          <option value="">Не указан</option>
          <option value="low">Низкий</option>
          <option value="medium">Средний</option>
          <option value="high">Высокий</option>
        </select>
      </div>

      <div className="todo-hub-modal-actions">
        <button type="button" onClick={onClose}>
          Отмена
        </button>
        <button type="submit" className="mod-cta">
          {task ? "Сохранить" : "Создать"}
        </button>
      </div>
    </form>
  );
}
