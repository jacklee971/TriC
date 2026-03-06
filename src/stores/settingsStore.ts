import { create } from "zustand";
import { settingsQueries } from "@/lib/database";

interface SettingsState {
  timeblockStartHour: number;
  timeblockEndHour: number;
  inboxShortcut: string;
  wmShortcut: string;
  shutdownRemindTime: string;
  isLoaded: boolean;

  init(): Promise<void>;
  setTimeblockStartHour(hour: number): Promise<void>;
  setTimeblockEndHour(hour: number): Promise<void>;
  setInboxShortcut(shortcut: string): Promise<void>;
  setWmShortcut(shortcut: string): Promise<void>;
  setShutdownRemindTime(time: string): Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  timeblockStartHour: 9,
  timeblockEndHour: 18,
  inboxShortcut: "CommandOrControl+Shift+1",
  wmShortcut: "CommandOrControl+Shift+2",
  shutdownRemindTime: "",
  isLoaded: false,

  async init() {
    const all = await settingsQueries.getAll();
    set({
      timeblockStartHour: parseInt(all["timeblock_start_hour"] ?? "9", 10),
      timeblockEndHour: parseInt(all["timeblock_end_hour"] ?? "18", 10),
      inboxShortcut: all["inbox_shortcut"] ?? "CommandOrControl+Shift+1",
      wmShortcut: all["wm_shortcut"] ?? "CommandOrControl+Shift+2",
      shutdownRemindTime: all["shutdown_remind_time"] ?? "",
      isLoaded: true,
    });
  },

  async setTimeblockStartHour(hour: number) {
    await settingsQueries.set("timeblock_start_hour", String(hour));
    set({ timeblockStartHour: hour });
  },

  async setTimeblockEndHour(hour: number) {
    await settingsQueries.set("timeblock_end_hour", String(hour));
    set({ timeblockEndHour: hour });
  },

  async setInboxShortcut(shortcut: string) {
    await settingsQueries.set("inbox_shortcut", shortcut);
    set({ inboxShortcut: shortcut });
  },

  async setWmShortcut(shortcut: string) {
    await settingsQueries.set("wm_shortcut", shortcut);
    set({ wmShortcut: shortcut });
  },

  async setShutdownRemindTime(time: string) {
    await settingsQueries.set("shutdown_remind_time", time);
    set({ shutdownRemindTime: time });
  },
}));
