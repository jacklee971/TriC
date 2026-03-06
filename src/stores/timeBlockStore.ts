import { create } from "zustand";
import { format } from "date-fns";
import { timeBlockQueries } from "@/lib/database";
import type { TimeBlock, CreateTimeBlockInput } from "@/types";

// Counter to prevent stale responses from overwriting newer state
let setDateRequestId = 0;

interface TimeBlockState {
  currentDate: Date;
  timeBlocks: TimeBlock[];
  allScheduledTaskIds: Set<string>;
  isLoaded: boolean;

  init(): Promise<void>;
  setDate(date: Date): Promise<void>;
  addTimeBlock(input: CreateTimeBlockInput): Promise<void>;
  updateTimeBlock(id: string, input: Partial<CreateTimeBlockInput>): Promise<void>;
  updateTimes(id: string, startTime: string, endTime: string): Promise<void>;
  deleteTimeBlock(id: string): Promise<void>;
  refreshBlocks(): Promise<void>;
  refreshScheduledTaskIds(): Promise<void>;
}

export const useTimeBlockStore = create<TimeBlockState>((set, get) => ({
  currentDate: new Date(),
  timeBlocks: [],
  allScheduledTaskIds: new Set<string>(),
  isLoaded: false,

  async init() {
    const dateStr = format(get().currentDate, "yyyy-MM-dd");
    const [blocks, scheduledIds] = await Promise.all([
      timeBlockQueries.getByDate(dateStr),
      timeBlockQueries.getAllScheduledTaskIds(),
    ]);
    set({ timeBlocks: blocks, allScheduledTaskIds: new Set(scheduledIds), isLoaded: true });
  },

  async setDate(date: Date) {
    const requestId = ++setDateRequestId;
    set({ currentDate: date });
    const dateStr = format(date, "yyyy-MM-dd");
    const blocks = await timeBlockQueries.getByDate(dateStr);
    // Ignore stale response if a newer setDate call was made
    if (requestId !== setDateRequestId) return;
    set({ timeBlocks: blocks });
  },

  async addTimeBlock(input: CreateTimeBlockInput) {
    const block = await timeBlockQueries.create(input);
    set((s) => {
      const newScheduled = new Set(s.allScheduledTaskIds);
      if (block.taskId) newScheduled.add(block.taskId);
      return { timeBlocks: [...s.timeBlocks, block], allScheduledTaskIds: newScheduled };
    });
  },

  async updateTimeBlock(id: string, input: Partial<CreateTimeBlockInput>) {
    await timeBlockQueries.update(id, input);
    set((s) => ({
      timeBlocks: s.timeBlocks.map((b) =>
        b.id === id ? { ...b, ...input } : b,
      ),
    }));
    // Refresh scheduled task IDs when taskId assignment changes
    if (input.taskId !== undefined) {
      const ids = await timeBlockQueries.getAllScheduledTaskIds();
      set({ allScheduledTaskIds: new Set(ids) });
    }
  },

  async updateTimes(id: string, startTime: string, endTime: string) {
    await timeBlockQueries.updateTimes(id, startTime, endTime);
    set((s) => ({
      timeBlocks: s.timeBlocks.map((b) =>
        b.id === id ? { ...b, startTime, endTime } : b,
      ),
    }));
  },

  async deleteTimeBlock(id: string) {
    const block = get().timeBlocks.find((b) => b.id === id);
    await timeBlockQueries.delete(id);
    set((s) => ({ timeBlocks: s.timeBlocks.filter((b) => b.id !== id) }));
    // Refresh scheduled task IDs (the deleted block's task may still be scheduled on other dates)
    if (block?.taskId) {
      const ids = await timeBlockQueries.getAllScheduledTaskIds();
      set({ allScheduledTaskIds: new Set(ids) });
    }
  },

  async refreshBlocks() {
    const dateStr = format(get().currentDate, "yyyy-MM-dd");
    const blocks = await timeBlockQueries.getByDate(dateStr);
    set({ timeBlocks: blocks });
  },

  async refreshScheduledTaskIds() {
    const ids = await timeBlockQueries.getAllScheduledTaskIds();
    set({ allScheduledTaskIds: new Set(ids) });
  },
}));
