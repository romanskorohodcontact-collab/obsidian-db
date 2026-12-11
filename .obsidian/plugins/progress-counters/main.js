const { Plugin, Notice } = require("obsidian");

const DEFAULT_DATA = { counters: {} };
const DEFAULT_COLOR = "#0d9488";

function isValidColor(value) {
  return typeof value === "string" &&
    (/^#[0-9a-fA-F]{6}$/.test(value) || /^#[0-9a-fA-F]{3}$/.test(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

module.exports = class ProgressCountersPlugin extends Plugin {
  async onload() {
    const saved = await this.loadData();
    this.data = {
      ...DEFAULT_DATA,
      ...(saved || {}),
      counters: { ...((saved && saved.counters) || {}) }
    };

    this.registerMarkdownCodeBlockProcessor("counter", (source, element) => {
      this.renderCounter(source, element);
    });
  }

  async saveCounter(id, value) {
    this.data.counters[id] = value;
    await this.saveData(this.data);
  }

  renderCounter(source, container) {
    let config;

    try {
      config = JSON.parse(source);
    } catch (error) {
      container.createEl("div", {
        text: "Ошибка счётчика: проверьте JSON в блоке counter.",
        cls: "pc-error"
      });
      return;
    }

    const id = typeof config.id === "string" ? config.id.trim() : "";
    const title = typeof config.title === "string" ? config.title : "Счётчик";
    const max = Number(config.max);
    const initial = Number(config.value ?? 0);
    const color = isValidColor(config.color) ? config.color : DEFAULT_COLOR;

    if (!id || !Number.isFinite(max) || max <= 0 ||
        !Number.isFinite(initial) || initial < 0) {
      container.createEl("div", {
        text: "Ошибка счётчика: укажите уникальный id, max > 0 и value ≥ 0.",
        cls: "pc-error"
      });
      return;
    }

    const safeMax = Math.floor(max);
    const savedValue = this.data.counters[id];
    let value = clamp(
      Number.isFinite(savedValue) ? savedValue : Math.floor(initial),
      0,
      safeMax
    );

    const card = container.createDiv({ cls: "pc-card" });
    card.style.setProperty("--pc-accent", color);

    const header = card.createDiv({ cls: "pc-header" });
    header.createDiv({ text: title, cls: "pc-title" });

    const valueRow = card.createDiv({ cls: "pc-value-row" });
    const valueDisplay = valueRow.createDiv({ cls: "pc-value" });
    const separator = valueRow.createSpan({ text: "/", cls: "pc-separator" });
    const maxDisplay = valueRow.createSpan({
      text: String(safeMax),
      cls: "pc-max"
    });

    const progressTrack = card.createDiv({
      cls: "pc-progress-track",
      attr: { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(safeMax) }
    });
    const progressFill = progressTrack.createDiv({ cls: "pc-progress-fill" });

    const footer = card.createDiv({ cls: "pc-footer" });
    const controls = footer.createDiv({ cls: "pc-controls" });

    const minus = controls.createEl("button", {
      text: "−",
      cls: "pc-button pc-step-button",
      attr: { "aria-label": "Уменьшить значение", type: "button" }
    });
    const plus = controls.createEl("button", {
      text: "+",
      cls: "pc-button pc-step-button pc-primary-button",
      attr: { "aria-label": "Увеличить значение", type: "button" }
    });

    const input = footer.createEl("input", {
      cls: "pc-input",
      attr: {
        type: "number",
        min: "0",
        max: String(safeMax),
        step: "1",
        inputmode: "numeric",
        "aria-label": "Текущее значение"
      }
    });

    const reset = footer.createEl("button", {
      text: "Сбросить",
      cls: "pc-button pc-reset-button",
      attr: { type: "button" }
    });

    let saveTimer;
    const persist = () => {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        this.saveCounter(id, value).catch(() => {
          new Notice("Не удалось сохранить значение счётчика.");
        });
      }, 120);
    };

    const update = (shouldSave = true) => {
      const percent = safeMax > 0 ? (value / safeMax) * 100 : 0;
      valueDisplay.setText(String(value));
      input.value = String(value);
      progressFill.style.width = `${percent}%`;
      progressTrack.setAttribute("aria-valuenow", String(value));
      progressTrack.setAttribute("aria-valuetext", `${value} из ${safeMax}`);
      minus.disabled = value <= 0;
      plus.disabled = value >= safeMax;
      reset.disabled = value === 0;
      if (shouldSave) persist();
    };

    minus.addEventListener("click", () => {
      value = clamp(value - 1, 0, safeMax);
      update();
    });

    plus.addEventListener("click", () => {
      value = clamp(value + 1, 0, safeMax);
      update();
    });

    reset.addEventListener("click", () => {
      value = 0;
      update();
    });

    const commitInput = () => {
      if (input.value.trim() === "") {
        input.value = String(value);
        return;
      }
      const parsed = Number(input.value);
      if (!Number.isFinite(parsed)) {
        input.value = String(value);
        return;
      }
      value = clamp(Math.floor(parsed), 0, safeMax);
      update();
    };

    input.addEventListener("change", commitInput);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        commitInput();
        input.blur();
      }
      if (event.key === "Escape") {
        input.value = String(value);
        input.blur();
      }
    });

    update(false);
  }
};
