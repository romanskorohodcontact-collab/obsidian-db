import { useSyncExternalStore } from "react";

import type { TodoStore } from "../store/TodoStore";
import type { PluginData } from "../types";

export function useStoreData(store: TodoStore): PluginData {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
}
