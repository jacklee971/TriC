import { create } from "zustand";
import { workingMemoryQueries } from "@/lib/database";

interface WorkingMemoryState {
  content: string;
  isLoaded: boolean;

  init(): Promise<void>;
  reload(): Promise<void>;
  updateContent(content: string): void;
  flushAndGetContent(): Promise<string>;
  setContentFromEvent(content: string): void;
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export const useWorkingMemoryStore = create<WorkingMemoryState>((set, get) => ({
  content: "",
  isLoaded: false,

  async init() {
    const wm = await workingMemoryQueries.get();
    set({ content: wm.content, isLoaded: true });
  },

  // Always reload from DB regardless of isLoaded
  async reload() {
    const wm = await workingMemoryQueries.get();
    set({ content: wm.content, isLoaded: true });
  },

  updateContent(content: string) {
    // Optimistic UI update
    set({ content });

    // Debounced DB write (500ms)
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      workingMemoryQueries.update(content);
    }, 500);
  },

  // Flush pending debounce, write to DB, and return current content
  async flushAndGetContent(): Promise<string> {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    const { content } = get();
    await workingMemoryQueries.update(content);
    return content;
  },

  // Update store from cross-window event without writing to DB
  setContentFromEvent(content: string) {
    // Cancel any pending debounce to avoid overwriting with stale data
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    set({ content });
  },
}));
