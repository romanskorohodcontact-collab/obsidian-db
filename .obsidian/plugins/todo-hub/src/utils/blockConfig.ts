import { parseYaml } from "obsidian";

import type { BlockConfig } from "../types";

export function parseBlockConfig(source: string): BlockConfig {
  const trimmed = source.trim();
  if (!trimmed) {
    return {};
  }

  try {
    const parsed = parseYaml(trimmed);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const config = parsed as Record<string, unknown>;
    return {
      title: typeof config.title === "string" ? config.title : undefined,
      showCompleted:
        typeof config.showCompleted === "boolean"
          ? config.showCompleted
          : undefined,
    };
  } catch {
    return {};
  }
}
