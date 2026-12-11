import type { App } from "obsidian";
import { PluginSettingTab, Setting } from "obsidian";

import { SORT_LABELS } from "../constants";
import type TodoHubPlugin from "../main";
import type { SortMode } from "../types";

export class TodoSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: TodoHubPlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Todo Hub" });

    const settings = this.plugin.store.getSettings();

    new Setting(containerEl)
      .setName("Показывать выполненные задачи")
      .setDesc(
        "Если выключено, выполненные задачи скрываются в блоках по умолчанию.",
      )
      .addToggle((toggle) =>
        toggle.setValue(settings.showCompleted).onChange((value) => {
          this.plugin.store.updateSettings({ showCompleted: value });
        }),
      );

    new Setting(containerEl)
      .setName("Подтверждать удаление")
      .setDesc("Показывать окно подтверждения перед удалением задачи.")
      .addToggle((toggle) =>
        toggle.setValue(settings.confirmDelete).onChange((value) => {
          this.plugin.store.updateSettings({ confirmDelete: value });
        }),
      );

    new Setting(containerEl)
      .setName("Сортировка задач")
      .setDesc("Порядок отображения задач в локальных и общих списках.")
      .addDropdown((dropdown) => {
        for (const [value, label] of Object.entries(SORT_LABELS)) {
          dropdown.addOption(value, label);
        }

        dropdown.setValue(settings.sortMode).onChange((value) => {
          this.plugin.store.updateSettings({ sortMode: value as SortMode });
        });
      });

    containerEl.createEl("h3", { text: "Хранилище" });
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: "Задачи хранятся в data.json внутри папки плагина. Не удаляйте этот файл без резервной копии.",
    });
  }
}
