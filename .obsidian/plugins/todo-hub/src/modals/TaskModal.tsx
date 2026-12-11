import type { App } from "obsidian";
import { Modal } from "obsidian";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";

import { TaskForm } from "../react/TaskForm";
import type { TodoStore } from "../store/TodoStore";
import type { Task } from "../types";

export interface TaskModalOptions {
  notePath: string;
  noteName: string;
  task?: Task;
}

export class TaskModal extends Modal {
  private root: Root | null = null;

  constructor(
    app: App,
    private readonly store: TodoStore,
    private readonly options: TaskModalOptions,
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText(
      this.options.task ? "Редактировать задачу" : "Новая задача",
    );
    this.contentEl.addClass("todo-hub-modal-content");
    this.root = createRoot(this.contentEl);
    this.root.render(
      <TaskForm
        store={this.store}
        notePath={this.options.notePath}
        noteName={this.options.noteName}
        task={this.options.task}
        onClose={() => this.close()}
      />,
    );
  }

  onClose(): void {
    this.root?.unmount();
    this.root = null;
    this.contentEl.empty();
  }
}
