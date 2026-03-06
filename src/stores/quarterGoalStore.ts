import { create } from "zustand";
import { quarterGoalQueries } from "@/lib/database";
import { useTaskStore } from "@/stores/taskStore";
import { calculatePosition } from "@/lib/position";
import type { QuarterGoal, CreateQuarterGoalInput } from "@/types";

interface QuarterGoalState {
  goals: QuarterGoal[];
  selectedYear: number;
  isLoaded: boolean;

  init(): Promise<void>;
  loadYear(year: number): Promise<void>;
  addGoal(input: CreateQuarterGoalInput): Promise<void>;
  updateGoal(id: string, fields: { title?: string; description?: string; progress?: number }): Promise<void>;
  deleteGoal(id: string): Promise<void>;
  getCurrentQuarterGoals(): QuarterGoal[];
}

function getCurrentYearQuarter() {
  const now = new Date();
  return { year: now.getFullYear(), quarter: Math.ceil((now.getMonth() + 1) / 3) };
}

export const useQuarterGoalStore = create<QuarterGoalState>((set, get) => ({
  goals: [],
  selectedYear: new Date().getFullYear(),
  isLoaded: false,

  async init() {
    const { year } = getCurrentYearQuarter();
    const goals = await quarterGoalQueries.getByYear(year);
    set({ goals, selectedYear: year, isLoaded: true });
  },

  async loadYear(year: number) {
    const goals = await quarterGoalQueries.getByYear(year);
    set({ goals, selectedYear: year });
  },

  async addGoal(input: CreateQuarterGoalInput) {
    const existing = get().goals.filter((g) => g.quarter === input.quarter);
    const lastItem = existing[existing.length - 1];
    const lastPos = lastItem ? (lastItem.position ?? 0) : null;
    const position = calculatePosition(lastPos, null);
    const goal = await quarterGoalQueries.create(input, position);
    set((s) => ({ goals: [...s.goals, goal] }));
  },

  async updateGoal(id: string, fields: { title?: string; description?: string; progress?: number }) {
    await quarterGoalQueries.update(id, fields);
    set((s) => ({
      goals: s.goals.map((g) => (g.id === id ? { ...g, ...fields } : g)),
    }));
  },

  async deleteGoal(id: string) {
    await quarterGoalQueries.delete(id);
    set((s) => ({ goals: s.goals.filter((g) => g.id !== id) }));
    // Refresh kanban so tasks with nullified quarter_goal_id update in UI
    await useTaskStore.getState().refreshKanban();
  },

  getCurrentQuarterGoals() {
    const { quarter } = getCurrentYearQuarter();
    return get().goals.filter((g) => g.quarter === quarter);
  },
}));
