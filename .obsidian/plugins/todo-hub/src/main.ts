import {
  MarkdownView,
  Notice,
  Plugin,
  TFile,
} from "obsidian";

import { TodoBlockChild } from "./blocks/TodoBlockChild";
import { BLOCK_GLOBAL, BLOCK_LOCAL } from "./constants";
import { TaskModal } from "./modals/TaskModal";
import { TodoSettingTab } from "./settings/TodoSettingTab";
import { normalizeData } from "./store/storage";
import { TodoStore } from "./store/TodoStore";

export default class TodoHubPlugin extends Plugin {
  store!: TodoStore;

  async onload(): Promise<void> {
    const data = normalizeData(await this.loadData());

    this.store = new TodoStore(data, async (nextData) => {
      await this.saveData(nextData);
    });

    this.registerMarkdownCodeBlockProcessor(
      BLOCK_LOCAL,
      (source, el, ctx) => {
        ctx.addChild(new TodoBlockChild(el, this, source, ctx, "local"));
      },
    );

    this.registerMarkdownCodeBlockProcessor(
      BLOCK_GLOBAL,
      (source, el, ctx) => {
        ctx.addChild(new TodoBlockChild(el, this, source, ctx, "global"));
      },
    );

    this.addRibbonIcon("list-todo", "Создать задачу", () => {
      this.openCreateTaskModal();
    });

    this.addCommand({
      id: "create-task",
      name: "Создать задачу",
      callback: () => this.openCreateTaskModal(),
    });

    this.addCommand({
      id: "insert-local-block",
      name: "Вставить локальный список задач",
      callback: () => this.insertBlock(BLOCK_LOCAL),
    });

    this.addCommand({
      id: "insert-global-block",
      name: "Вставить общий список задач",
      callback: () => this.insertBlock(BLOCK_GLOBAL),
    });

    this.addSettingTab(new TodoSettingTab(this.app, this));

    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        if (file instanceof TFile) {
          this.store.renameNote(oldPath, file.path, file.basename);
        }
      }),
    );
  }

  onunload(): void {
    void this.store?.flush();
    this.store?.destroy();
  }

  openCreateTaskModal(): void {
    const file = this.app.workspace.getActiveFile();

    if (!file) {
      new Notice("Откройте заметку, чтобы создать задачу.");
      return;
    }

    new TaskModal(this.app, this.store, {
      notePath: file.path,
      noteName: file.basename,
    }).open();
  }

  openNote(notePath: string): void {
    const file = this.app.vault.getAbstractFileByPath(notePath);

    if (!(file instanceof TFile)) {
      new Notice("Заметка не найдена.");
      return;
    }

    void this.app.workspace.getLeaf(false).openFile(file);
  }

  private insertBlock(language: string): void {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);

    if (!view) {
      new Notice("Откройте заметку в режиме редактирования.");
      return;
    }

    view.editor.replaceSelection(`\`\`\`${language}\n\`\`\`\n`);
  }
}
