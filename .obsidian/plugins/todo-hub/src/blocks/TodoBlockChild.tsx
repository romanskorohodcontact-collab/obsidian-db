import type {
  MarkdownPostProcessorContext,
} from "obsidian";
import { MarkdownRenderChild } from "obsidian";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";

import type TodoHubPlugin from "../main";
import { TodoBlock } from "../react/TodoBlock";
import type { BlockMode } from "../types";

export class TodoBlockChild extends MarkdownRenderChild {
  private root: Root | null = null;

  constructor(
    containerEl: HTMLElement,
    private readonly plugin: TodoHubPlugin,
    private readonly source: string,
    private readonly ctx: MarkdownPostProcessorContext,
    private readonly mode: BlockMode,
  ) {
    super(containerEl);
  }

  onload(): void {
    this.root = createRoot(this.containerEl);
    this.root.render(
      <TodoBlock
        plugin={this.plugin}
        mode={this.mode}
        sourcePath={this.ctx.sourcePath}
        source={this.source}
      />,
    );
  }

  onunload(): void {
    this.root?.unmount();
    this.root = null;
  }
}
