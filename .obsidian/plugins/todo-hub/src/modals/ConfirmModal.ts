import type { App } from "obsidian";
import { Modal } from "obsidian";

export class ConfirmModal extends Modal {
  constructor(
    app: App,
    private readonly message: string,
    private readonly onConfirm: () => void,
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText("Подтверждение");
    this.contentEl.createEl("p", { text: this.message });

    const actions = this.contentEl.createDiv({
      cls: "todo-hub-modal-actions",
    });

    const cancelButton = actions.createEl("button", { text: "Отмена" });
    cancelButton.addEventListener("click", () => this.close());

    const confirmButton = actions.createEl("button", {
      text: "Удалить",
      cls: "mod-warning",
    });
    confirmButton.addEventListener("click", () => {
      this.close();
      this.onConfirm();
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
