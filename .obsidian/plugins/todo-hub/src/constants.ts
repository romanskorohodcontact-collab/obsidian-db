export const DATA_VERSION = 1;

export const BLOCK_LOCAL = "todo";
export const BLOCK_GLOBAL = "todo-all";

export const PRIORITY_LABELS: Record<string, string> = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
};

export const PRIORITY_ORDER: Record<string, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export const SORT_LABELS: Record<string, string> = {
  manual: "Вручную",
  created: "По дате создания",
  due: "По сроку",
  priority: "По приоритету",
};
