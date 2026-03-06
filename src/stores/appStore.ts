import { create } from "zustand";
import type { ActiveTab } from "@/types";

interface AppState {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isShutdownDialogOpen: boolean;
  setShutdownDialogOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  isDbInitialized: boolean;
  setDbInitialized: (initialized: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeTab: "inbox",
  setActiveTab: (tab) => set({ activeTab: tab }),
  isShutdownDialogOpen: false,
  setShutdownDialogOpen: (open) => set({ isShutdownDialogOpen: open }),
  isSettingsOpen: false,
  setSettingsOpen: (open) => set({ isSettingsOpen: open }),
  isDbInitialized: false,
  setDbInitialized: (initialized) => set({ isDbInitialized: initialized }),
}));
