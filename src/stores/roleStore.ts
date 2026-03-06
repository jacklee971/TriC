import { create } from "zustand";
import { roleQueries } from "@/lib/database";
import { useTaskStore } from "@/stores/taskStore";
import { useTimeBlockStore } from "@/stores/timeBlockStore";
import type { Role } from "@/types";

interface RoleState {
  roles: Role[];
  isLoaded: boolean;

  init(): Promise<void>;
  addRole(name: string, color: string): Promise<void>;
  updateRole(id: string, name: string, color: string): Promise<void>;
  deleteRole(id: string): Promise<void>;
}

export const useRoleStore = create<RoleState>((set, get) => ({
  roles: [],
  isLoaded: false,

  async init() {
    const roles = await roleQueries.getRoles();
    set({ roles, isLoaded: true });
  },

  async addRole(name: string, color: string) {
    const maxPos = Math.max(0, ...get().roles.map((r) => r.position ?? 0));
    const role = await roleQueries.createRole(name, color, maxPos + 1);
    set((s) => ({ roles: [...s.roles, role] }));
  },

  async updateRole(id: string, name: string, color: string) {
    await roleQueries.updateRole(id, name, color);
    set((s) => ({
      roles: s.roles.map((r) => (r.id === id ? { ...r, name, color } : r)),
    }));
  },

  async deleteRole(id: string) {
    await roleQueries.deleteRole(id);
    set((s) => ({ roles: s.roles.filter((r) => r.id !== id) }));
    // Refresh related stores since FK ON DELETE SET NULL affects tasks and time blocks
    await useTaskStore.getState().refreshKanban();
    await useTimeBlockStore.getState().refreshBlocks();
  },
}));
