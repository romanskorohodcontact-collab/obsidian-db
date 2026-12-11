export type Priority = "low" | "medium" | "high";

export type SortMode = "manual" | "created" | "due" | "priority";

export interface Task {
  id: string;
  listId: string;
  text: string;
  description?: string;
  completed: boolean;
  notePath: string;
  noteName: string;
  dueDate?: string;
  priority?: Priority;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface TodoList {
  id: string;
  notePath: string;
  noteName: string;
  title?: string;
  taskIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface TodoSettings {
  showCompleted: boolean;
  confirmDelete: boolean;
  sortMode: SortMode;
}

export interface PluginData {
  version: number;
  lists: Record<string, TodoList>;
  tasks: Record<string, Task>;
  settings: TodoSettings;
}

export interface TaskInput {
  text: string;
  description?: string;
  notePath: string;
  noteName: string;
  listId?: string;
  dueDate?: string;
  priority?: Priority;
}

export interface TaskPatch {
  text?: string;
  description?: string;
  completed?: boolean;
  dueDate?: string;
  priority?: Priority | null;
}

export interface TaskGroup {
  notePath: string;
  noteName: string;
  tasks: Task[];
}

export interface BlockConfig {
  title?: string;
  showCompleted?: boolean;
}

export type BlockMode = "local" | "global";
