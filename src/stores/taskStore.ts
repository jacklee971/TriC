import { create } from "zustand";
import { taskQueries, timeBlockQueries } from "@/lib/database";
import { useTimeBlockStore } from "@/stores/timeBlockStore";
import type { Task, ColumnStatus, MoveToKanbanInput } from "@/types";

interface TaskState {
  inboxTasks: Task[];
  kanbanTasks: Task[];
  isLoaded: boolean;

  init(): Promise<void>;
  refreshInbox(): Promise<void>;
  refreshKanban(): Promise<void>;

  addInboxTask(text: string): Promise<Task>;
  toggleComplete(taskId: string): Promise<void>;
  deleteTask(taskId: string): Promise<void>;
  moveToKanban(input: MoveToKanbanInput): Promise<void>;
  updateTaskPosition(taskId: string, columnStatus: ColumnStatus, position: number): Promise<void>;
  updateTaskText(taskId: string, text: string): Promise<void>;
  updateEstimatedMin(taskId: string, estimatedMin: number | null): Promise<void>;
  linkQuarterGoal(taskId: string, quarterGoalId: string | null): Promise<void>;
  updateTaskNotes(taskId: string, notes: string | null): Promise<void>;
  changeTaskRole(taskId: string, roleId: string): Promise<void>;
  clearDoneTasks(roleId: string): Promise<void>;
  clearInbox(): Promise<void>;

  getInProgressCount(roleId: string): number;
  getUnprocessedInboxCount(): number;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  inboxTasks: [],
  kanbanTasks: [],
  isLoaded: false,

  async init() {
    const [inbox, kanban] = await Promise.all([
      taskQueries.getInboxTasks(),
      taskQueries.getAllKanbanTasks(),
    ]);
    set({ inboxTasks: inbox, kanbanTasks: kanban, isLoaded: true });
  },

  async refreshInbox() {
    const inbox = await taskQueries.getInboxTasks();
    set({ inboxTasks: inbox });
  },

  async refreshKanban() {
    const kanban = await taskQueries.getAllKanbanTasks();
    set({ kanbanTasks: kanban });
  },

  async addInboxTask(text: string) {
    const task = await taskQueries.createTask(text);
    set((s) => ({ inboxTasks: [task, ...s.inboxTasks] }));
    return task;
  },

  async toggleComplete(taskId: string) {
    const allTasks = [...get().inboxTasks, ...get().kanbanTasks];
    const task = allTasks.find((t) => t.id === taskId);
    if (!task) return;

    const isCompleted = !!task.completedAt;
    await taskQueries.toggleComplete(taskId, isCompleted);

    const now = new Date().toISOString();
    const updater = (t: Task) =>
      t.id === taskId
        ? { ...t, completedAt: isCompleted ? null : now, updatedAt: now }
        : t;

    set((s) => ({
      inboxTasks: s.inboxTasks.map(updater),
      kanbanTasks: s.kanbanTasks.map(updater),
    }));
  },

  async deleteTask(taskId: string) {
    // Delete associated time blocks first, then soft-delete the task
    await timeBlockQueries.deleteByTaskId(taskId);
    await taskQueries.deleteTask(taskId);
    set((s) => ({
      inboxTasks: s.inboxTasks.filter((t) => t.id !== taskId),
      kanbanTasks: s.kanbanTasks.filter((t) => t.id !== taskId),
    }));
    // Refresh time block store so UI updates immediately
    const tbStore = useTimeBlockStore.getState();
    await tbStore.refreshBlocks();
    await tbStore.refreshScheduledTaskIds();
  },

  async moveToKanban(input: MoveToKanbanInput) {
    // Guard against duplicate kanban entries (e.g. fast double-click)
    if (get().kanbanTasks.some((t) => t.id === input.taskId)) return;

    await taskQueries.moveToKanban(input);
    const task = get().inboxTasks.find((t) => t.id === input.taskId);
    if (!task) return;

    const movedTask: Task = {
      ...task,
      roleId: input.roleId,
      columnStatus: input.columnStatus,
      position: input.position,
      movedToBoard: true,
      updatedAt: new Date().toISOString(),
    };

    set((s) => ({
      // Mark as movedToBoard in inbox (shows with strikethrough)
      inboxTasks: s.inboxTasks.map((t) =>
        t.id === input.taskId ? { ...t, movedToBoard: true } : t,
      ),
      kanbanTasks: [...s.kanbanTasks, movedTask],
    }));
  },

  async updateTaskPosition(taskId: string, columnStatus: ColumnStatus, position: number) {
    await taskQueries.updateTaskPosition(taskId, columnStatus, position);
    set((s) => ({
      kanbanTasks: s.kanbanTasks.map((t) =>
        t.id === taskId
          ? { ...t, columnStatus, position, updatedAt: new Date().toISOString() }
          : t,
      ),
    }));
  },

  async updateTaskText(taskId: string, text: string) {
    await taskQueries.updateTaskText(taskId, text);
    const updater = (t: Task) =>
      t.id === taskId ? { ...t, text, updatedAt: new Date().toISOString() } : t;
    set((s) => ({
      inboxTasks: s.inboxTasks.map(updater),
      kanbanTasks: s.kanbanTasks.map(updater),
    }));
  },

  async updateEstimatedMin(taskId: string, estimatedMin: number | null) {
    await taskQueries.updateEstimatedMin(taskId, estimatedMin);
    set((s) => ({
      kanbanTasks: s.kanbanTasks.map((t) =>
        t.id === taskId ? { ...t, estimatedMin, updatedAt: new Date().toISOString() } : t,
      ),
    }));
  },

  async linkQuarterGoal(taskId: string, quarterGoalId: string | null) {
    await taskQueries.linkQuarterGoal(taskId, quarterGoalId);
    set((s) => ({
      kanbanTasks: s.kanbanTasks.map((t) =>
        t.id === taskId ? { ...t, quarterGoalId, updatedAt: new Date().toISOString() } : t,
      ),
    }));
  },

  async updateTaskNotes(taskId: string, notes: string | null) {
    await taskQueries.updateTaskNotes(taskId, notes);
    const updater = (t: Task) =>
      t.id === taskId ? { ...t, notes, updatedAt: new Date().toISOString() } : t;
    set((s) => ({
      inboxTasks: s.inboxTasks.map(updater),
      kanbanTasks: s.kanbanTasks.map(updater),
    }));
  },

  async changeTaskRole(taskId: string, roleId: string) {
    await taskQueries.changeRole(taskId, roleId);
    // Also update time blocks with this task to use the new role color
    await timeBlockQueries.updateRoleByTaskId(taskId, roleId);
    set((s) => ({
      kanbanTasks: s.kanbanTasks.map((t) =>
        t.id === taskId ? { ...t, roleId, updatedAt: new Date().toISOString() } : t,
      ),
    }));
    // Refresh time blocks to reflect new role color
    await useTimeBlockStore.getState().refreshBlocks();
  },

  async clearDoneTasks(roleId: string) {
    // Delete time blocks first (subquery depends on tasks not yet soft-deleted)
    await timeBlockQueries.deleteByDoneTasksInRole(roleId);
    await taskQueries.clearDoneTasks(roleId);
    set((s) => ({
      kanbanTasks: s.kanbanTasks.filter(
        (t) => !(t.roleId === roleId && t.columnStatus === "done"),
      ),
    }));
    // Refresh time block store so UI removes orphaned blocks
    const tbStore = useTimeBlockStore.getState();
    await tbStore.refreshBlocks();
    await tbStore.refreshScheduledTaskIds();
  },

  async clearInbox() {
    await taskQueries.clearInbox();
    // Remove unprocessed inbox tasks from state
    set((s) => ({
      inboxTasks: s.inboxTasks.filter((t) => t.movedToBoard),
    }));
  },

  getInProgressCount(roleId: string): number {
    return get().kanbanTasks.filter(
      (t) => t.roleId === roleId && t.columnStatus === "in_progress",
    ).length;
  },

  getUnprocessedInboxCount(): number {
    return get().inboxTasks.filter((t) => !t.movedToBoard).length;
  },
}));
