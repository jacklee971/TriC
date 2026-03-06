import { describe, it, expect, beforeEach, vi } from "vitest";
import { useTaskStore } from "@/stores/taskStore";
import type { Task } from "@/types";

// Mock the database module
vi.mock("@/lib/database", () => ({
  taskQueries: {
    getInboxTasks: vi.fn().mockResolvedValue([]),
    getAllKanbanTasks: vi.fn().mockResolvedValue([]),
    createTask: vi.fn().mockImplementation((text: string) => {
      const task: Task = {
        id: crypto.randomUUID(),
        text,
        createdAt: new Date().toISOString(),
        updatedAt: null,
        completedAt: null,
        roleId: null,
        columnStatus: null,
        position: null,
        estimatedMin: null,
        quarterGoalId: null,
        isDeleted: false,
        movedToBoard: false,
        notes: null,
      };
      return Promise.resolve(task);
    }),
    toggleComplete: vi.fn().mockResolvedValue(undefined),
    deleteTask: vi.fn().mockResolvedValue(undefined),
    moveToKanban: vi.fn().mockResolvedValue(undefined),
    updateTaskPosition: vi.fn().mockResolvedValue(undefined),
    updateTaskText: vi.fn().mockResolvedValue(undefined),
    updateEstimatedMin: vi.fn().mockResolvedValue(undefined),
    linkQuarterGoal: vi.fn().mockResolvedValue(undefined),
  },
  timeBlockQueries: {
    deleteByTaskId: vi.fn().mockResolvedValue(undefined),
    deleteByDoneTasksInRole: vi.fn().mockResolvedValue(undefined),
    getAllScheduledTaskIds: vi.fn().mockResolvedValue([]),
  },
}));

// Mock timeBlockStore
vi.mock("@/stores/timeBlockStore", () => ({
  useTimeBlockStore: {
    getState: vi.fn().mockReturnValue({
      refreshBlocks: vi.fn().mockResolvedValue(undefined),
      refreshScheduledTaskIds: vi.fn().mockResolvedValue(undefined),
    }),
  },
}));

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: crypto.randomUUID(),
    text: "Test task",
    createdAt: new Date().toISOString(),
    updatedAt: null,
    completedAt: null,
    roleId: null,
    columnStatus: null,
    position: null,
    estimatedMin: null,
    quarterGoalId: null,
    isDeleted: false,
    movedToBoard: false,
    notes: null,
    ...overrides,
  };
}

describe("taskStore", () => {
  beforeEach(() => {
    // Reset store state before each test
    useTaskStore.setState({
      inboxTasks: [],
      kanbanTasks: [],
      isLoaded: false,
    });
  });

  it("starts with empty state", () => {
    const state = useTaskStore.getState();
    expect(state.inboxTasks).toEqual([]);
    expect(state.kanbanTasks).toEqual([]);
    expect(state.isLoaded).toBe(false);
  });

  it("adds an inbox task and prepends to list", async () => {
    await useTaskStore.getState().addInboxTask("New task");
    const state = useTaskStore.getState();
    expect(state.inboxTasks).toHaveLength(1);
    expect(state.inboxTasks[0]!.text).toBe("New task");
    expect(state.inboxTasks[0]!.roleId).toBeNull();
  });

  it("deletes a task from inbox", async () => {
    const task = makeTask({ text: "To delete" });
    useTaskStore.setState({ inboxTasks: [task] });

    await useTaskStore.getState().deleteTask(task.id);
    expect(useTaskStore.getState().inboxTasks).toHaveLength(0);
  });

  it("deletes a task from kanban", async () => {
    const task = makeTask({ roleId: "role-1", columnStatus: "in_progress" });
    useTaskStore.setState({ kanbanTasks: [task] });

    await useTaskStore.getState().deleteTask(task.id);
    expect(useTaskStore.getState().kanbanTasks).toHaveLength(0);
  });

  it("toggles task completion", async () => {
    const task = makeTask();
    useTaskStore.setState({ inboxTasks: [task] });

    await useTaskStore.getState().toggleComplete(task.id);
    const updated = useTaskStore.getState().inboxTasks[0];
    expect(updated!.completedAt).not.toBeNull();
  });

  it("moves task to kanban", async () => {
    const task = makeTask({ text: "Move me" });
    useTaskStore.setState({ inboxTasks: [task] });

    await useTaskStore.getState().moveToKanban({
      taskId: task.id,
      roleId: "role-1",
      columnStatus: "to_be_processed",
      position: 65536,
    });

    const state = useTaskStore.getState();
    // Inbox task gets movedToBoard flag
    expect(state.inboxTasks[0]!.movedToBoard).toBe(true);
    // Kanban gets the new task
    expect(state.kanbanTasks).toHaveLength(1);
    expect(state.kanbanTasks[0]!.roleId).toBe("role-1");
    expect(state.kanbanTasks[0]!.columnStatus).toBe("to_be_processed");
  });

  it("counts in-progress tasks per role", () => {
    const tasks = [
      makeTask({ roleId: "role-1", columnStatus: "in_progress" }),
      makeTask({ roleId: "role-1", columnStatus: "in_progress" }),
      makeTask({ roleId: "role-1", columnStatus: "waiting" }),
      makeTask({ roleId: "role-2", columnStatus: "in_progress" }),
    ];
    useTaskStore.setState({ kanbanTasks: tasks });

    expect(useTaskStore.getState().getInProgressCount("role-1")).toBe(2);
    expect(useTaskStore.getState().getInProgressCount("role-2")).toBe(1);
  });

  it("counts unprocessed inbox tasks", () => {
    const tasks = [
      makeTask({ movedToBoard: false }),
      makeTask({ movedToBoard: false }),
      makeTask({ movedToBoard: true }),
    ];
    useTaskStore.setState({ inboxTasks: tasks });

    expect(useTaskStore.getState().getUnprocessedInboxCount()).toBe(2);
  });

  it("updates task position in kanban", async () => {
    const task = makeTask({ roleId: "role-1", columnStatus: "to_be_processed", position: 100 });
    useTaskStore.setState({ kanbanTasks: [task] });

    await useTaskStore.getState().updateTaskPosition(task.id, "in_progress", 200);
    const updated = useTaskStore.getState().kanbanTasks[0];
    expect(updated!.columnStatus).toBe("in_progress");
    expect(updated!.position).toBe(200);
  });

  it("updates task text", async () => {
    const task = makeTask({ text: "Original" });
    useTaskStore.setState({ inboxTasks: [task] });

    await useTaskStore.getState().updateTaskText(task.id, "Updated");
    expect(useTaskStore.getState().inboxTasks[0]!.text).toBe("Updated");
  });
});
