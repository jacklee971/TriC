import { create } from "zustand";
import {
  startOfWeek,
  addWeeks,
  addDays,
  format,
  isEqual,
  isBefore,
} from "date-fns";
import { weeklyPlanQueries, taskMentionQueries } from "@/lib/database";
import type { WeeklyPlan } from "@/types";

type WeekTab = "this" | "next";

interface WeeklyPlanState {
  currentPlan: WeeklyPlan | null;
  nextWeekPlan: WeeklyPlan | null;
  viewingArchive: WeeklyPlan | null;
  allPlans: WeeklyPlan[];
  mentionMap: Map<string, string[]>;
  activeTab: WeekTab;
  isLoaded: boolean;

  init(): Promise<void>;
  setActiveTab(tab: WeekTab): void;
  loadPlan(weekStart: string): Promise<void>;
  clearArchive(): void;
  updateContent(id: string, content: string): Promise<void>;
  ensureCurrentWeekPlan(): Promise<WeeklyPlan>;
  ensureNextWeekPlan(): Promise<WeeklyPlan>;
  autoPromote(): Promise<void>;
  refreshMentionMap(): Promise<void>;
}

/** Generate day-labeled headings for a week starting on the given Monday */
function generateWeekTemplate(weekStart: Date): string {
  const days = [
    "Monday", "Tuesday", "Wednesday", "Thursday",
    "Friday", "Saturday", "Sunday",
  ];
  const lines = days.map((day, i) => {
    const date = addDays(weekStart, i);
    const formatted = format(date, "M/d");
    return `<h2>${day} (${formatted})</h2><p></p>`;
  });
  return lines.join("\n");
}

function getThisWeekStart() {
  return startOfWeek(new Date(), { weekStartsOn: 1 });
}

function getNextWeekStart() {
  return addWeeks(getThisWeekStart(), 1);
}

export const useWeeklyPlanStore = create<WeeklyPlanState>((set, get) => ({
  currentPlan: null,
  nextWeekPlan: null,
  viewingArchive: null,
  allPlans: [],
  mentionMap: new Map(),
  activeTab: "this",
  isLoaded: false,

  async init() {
    // Auto-promote first, then load
    const [allPlans, mentionMap] = await Promise.all([
      weeklyPlanQueries.getAll(),
      taskMentionQueries.getAllMentionMap(),
    ]);
    const thisWeek = format(getThisWeekStart(), "yyyy-MM-dd");
    const nextWeek = format(getNextWeekStart(), "yyyy-MM-dd");
    const currentPlan = allPlans.find((p) => p.weekStart === thisWeek) ?? null;
    const nextWeekPlan = allPlans.find((p) => p.weekStart === nextWeek) ?? null;
    set({ allPlans, currentPlan, nextWeekPlan, mentionMap, isLoaded: true });

    // Run auto-promote
    await get().autoPromote();
  },

  setActiveTab(tab: WeekTab) {
    set({ activeTab: tab, viewingArchive: null });
  },

  async loadPlan(weekStart: string) {
    const plan = await weeklyPlanQueries.getByWeekStart(weekStart);
    set({ viewingArchive: plan });
  },

  clearArchive() {
    set({ viewingArchive: null });
  },

  async updateContent(id: string, content: string) {
    await weeklyPlanQueries.updateContent(id, content);
    const now = new Date().toISOString();
    set((s) => ({
      currentPlan: s.currentPlan?.id === id
        ? { ...s.currentPlan, content, updatedAt: now }
        : s.currentPlan,
      nextWeekPlan: s.nextWeekPlan?.id === id
        ? { ...s.nextWeekPlan, content, updatedAt: now }
        : s.nextWeekPlan,
      viewingArchive: s.viewingArchive?.id === id
        ? { ...s.viewingArchive, content, updatedAt: now }
        : s.viewingArchive,
      allPlans: s.allPlans.map((p) =>
        p.id === id ? { ...p, content, updatedAt: now } : p,
      ),
    }));
  },

  async ensureCurrentWeekPlan(): Promise<WeeklyPlan> {
    const weekStart = format(getThisWeekStart(), "yyyy-MM-dd");

    // Check in-memory first
    const existing = get().allPlans.find((p) => p.weekStart === weekStart);
    if (existing) {
      if (get().currentPlan?.id !== existing.id) {
        set({ currentPlan: existing });
      }
      return existing;
    }

    // Check DB to avoid duplicate creation (StrictMode safety)
    const dbPlan = await weeklyPlanQueries.getByWeekStart(weekStart);
    if (dbPlan) {
      set((s) => ({
        currentPlan: dbPlan,
        allPlans: s.allPlans.some((p) => p.id === dbPlan.id)
          ? s.allPlans : [dbPlan, ...s.allPlans],
      }));
      return dbPlan;
    }

    // Create — handle UNIQUE constraint race (StrictMode double-mount)
    try {
      const template = generateWeekTemplate(getThisWeekStart());
      const plan = await weeklyPlanQueries.create(weekStart, template);
      set((s) => ({
        currentPlan: plan,
        allPlans: [plan, ...s.allPlans],
      }));
      return plan;
    } catch (err) {
      // Only recover from UNIQUE constraint errors (StrictMode race)
      const isUniqueError = err instanceof Error && /unique|constraint/i.test(err.message);
      if (!isUniqueError) throw err;
      const racePlan = await weeklyPlanQueries.getByWeekStart(weekStart);
      if (racePlan) {
        set((s) => ({
          currentPlan: racePlan,
          allPlans: s.allPlans.some((p) => p.id === racePlan.id)
            ? s.allPlans : [racePlan, ...s.allPlans],
        }));
        return racePlan;
      }
      throw new Error(`Failed to ensure weekly plan for ${weekStart}`);
    }
  },

  async ensureNextWeekPlan(): Promise<WeeklyPlan> {
    const weekStart = format(getNextWeekStart(), "yyyy-MM-dd");

    // Check in-memory first
    const existing = get().allPlans.find((p) => p.weekStart === weekStart);
    if (existing) {
      if (get().nextWeekPlan?.id !== existing.id) {
        set({ nextWeekPlan: existing });
      }
      return existing;
    }

    // Check DB to avoid duplicate creation (StrictMode safety)
    const dbPlan = await weeklyPlanQueries.getByWeekStart(weekStart);
    if (dbPlan) {
      set((s) => ({
        nextWeekPlan: dbPlan,
        allPlans: s.allPlans.some((p) => p.id === dbPlan.id)
          ? s.allPlans : [dbPlan, ...s.allPlans],
      }));
      return dbPlan;
    }

    // Create — handle UNIQUE constraint race (StrictMode double-mount)
    try {
      const template = generateWeekTemplate(getNextWeekStart());
      const plan = await weeklyPlanQueries.create(weekStart, template);
      set((s) => ({
        nextWeekPlan: plan,
        allPlans: [plan, ...s.allPlans],
      }));
      return plan;
    } catch (err) {
      // Only recover from UNIQUE constraint errors (StrictMode race)
      const isUniqueError = err instanceof Error && /unique|constraint/i.test(err.message);
      if (!isUniqueError) throw err;
      const racePlan = await weeklyPlanQueries.getByWeekStart(weekStart);
      if (racePlan) {
        set((s) => ({
          nextWeekPlan: racePlan,
          allPlans: s.allPlans.some((p) => p.id === racePlan.id)
            ? s.allPlans : [racePlan, ...s.allPlans],
        }));
        return racePlan;
      }
      throw new Error(`Failed to ensure weekly plan for ${weekStart}`);
    }
  },

  async refreshMentionMap() {
    const mentionMap = await taskMentionQueries.getAllMentionMap();
    set({ mentionMap });
  },

  async autoPromote() {
    // If the "next week" plan's weekStart matches this week, it becomes current
    const { nextWeekPlan } = get();
    if (!nextWeekPlan) return;

    const thisWeek = getThisWeekStart();
    const planWeek = new Date(nextWeekPlan.weekStart);

    if (isEqual(planWeek, thisWeek) || isBefore(planWeek, thisWeek)) {
      // Next week plan has become this week
      set({ currentPlan: nextWeekPlan, nextWeekPlan: null });
    }
  },
}));
