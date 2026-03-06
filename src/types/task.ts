/** Kanban column status */
export type ColumnStatus = "to_be_processed" | "waiting" | "in_progress" | "done";

/**
 * Task status (derived)
 * - inbox: roleId is null and movedToBoard is false
 * - board: roleId is non-null (movedToBoard is true)
 * - completed: completedAt is non-null
 * - deleted: isDeleted is true
 */
export type TaskStatus = "inbox" | "board" | "completed" | "deleted";

/** Task (inbox + kanban card) */
export interface Task {
  id: string;
  text: string;
  createdAt: string;
  updatedAt: string | null;
  completedAt: string | null;
  /** Kanban assignment - role ID (null = inbox) */
  roleId: string | null;
  /** Kanban assignment - column status (null = inbox) */
  columnStatus: ColumnStatus | null;
  /** Sort order within kanban column (fractional indexing) */
  position: number | null;
  /** Estimated duration in minutes */
  estimatedMin: number | null;
  /** Linked quarter goal */
  quarterGoalId: string | null;
  /** Soft delete flag */
  isDeleted: boolean;
  /** Whether this task has been moved to a kanban board */
  movedToBoard: boolean;
  /** Free-form notes / memo */
  notes: string | null;
}

export interface CreateTaskInput {
  text: string;
}

export interface MoveToKanbanInput {
  taskId: string;
  roleId: string;
  columnStatus: ColumnStatus;
  position: number;
}
