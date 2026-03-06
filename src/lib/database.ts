import Database from "@tauri-apps/plugin-sql";
import type {
  Task,
  Role,
  TimeBlock,
  WeeklyPlan,
  QuarterGoal,
  WorkingMemory,
  ShutdownLog,
  TaskMention,
  ColumnStatus,
  CreateTimeBlockInput,
  CreateQuarterGoalInput,
  MoveToKanbanInput,
} from "@/types";

// Singleton DB connection (Promise caching to prevent race conditions)
let dbPromise: Promise<Database> | null = null;

export function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = Database.load("sqlite:tric.db")
      .then(async (db) => {
        // Enable FK constraint enforcement (off by default in SQLite)
        await db.execute("PRAGMA foreign_keys = ON");
        return db;
      })
      .catch((err) => {
        // Clear cached rejected promise so next call retries
        dbPromise = null;
        throw err;
      });
  }
  return dbPromise;
}

// --- Task Queries ---

export const taskQueries = {
  async getInboxTasks(): Promise<Task[]> {
    const db = await getDb();
    return db.select<Task[]>(
      `SELECT id, text, created_at AS createdAt, updated_at AS updatedAt,
              completed_at AS completedAt, role_id AS roleId,
              column_status AS columnStatus, position,
              estimated_min AS estimatedMin, quarter_goal_id AS quarterGoalId,
              is_deleted AS isDeleted, moved_to_board AS movedToBoard, notes
       FROM tasks
       WHERE is_deleted = FALSE AND moved_to_board = FALSE AND role_id IS NULL
       ORDER BY created_at DESC`,
    );
  },

  async getMovedToBoard(): Promise<Task[]> {
    const db = await getDb();
    return db.select<Task[]>(
      `SELECT id, text, created_at AS createdAt, updated_at AS updatedAt,
              completed_at AS completedAt, role_id AS roleId,
              column_status AS columnStatus, position,
              estimated_min AS estimatedMin, quarter_goal_id AS quarterGoalId,
              is_deleted AS isDeleted, moved_to_board AS movedToBoard, notes
       FROM tasks
       WHERE is_deleted = FALSE AND moved_to_board = TRUE
       ORDER BY updated_at DESC`,
    );
  },

  async getAllKanbanTasks(): Promise<Task[]> {
    const db = await getDb();
    return db.select<Task[]>(
      `SELECT id, text, created_at AS createdAt, updated_at AS updatedAt,
              completed_at AS completedAt, role_id AS roleId,
              column_status AS columnStatus, position,
              estimated_min AS estimatedMin, quarter_goal_id AS quarterGoalId,
              is_deleted AS isDeleted, moved_to_board AS movedToBoard, notes
       FROM tasks
       WHERE role_id IS NOT NULL AND is_deleted = FALSE
       ORDER BY position ASC`,
    );
  },

  async createTask(text: string): Promise<Task> {
    const db = await getDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.execute(
      `INSERT INTO tasks (id, text, created_at) VALUES ($1, $2, $3)`,
      [id, text, now],
    );
    return {
      id,
      text,
      createdAt: now,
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
  },

  async toggleComplete(taskId: string, currentlyCompleted: boolean): Promise<void> {
    const db = await getDb();
    const now = currentlyCompleted ? null : new Date().toISOString();
    await db.execute(
      `UPDATE tasks SET completed_at = $1, updated_at = $2 WHERE id = $3`,
      [now, new Date().toISOString(), taskId],
    );
  },

  async deleteTask(taskId: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET is_deleted = TRUE, updated_at = $1 WHERE id = $2`,
      [new Date().toISOString(), taskId],
    );
  },

  async updateTaskPosition(
    taskId: string,
    columnStatus: ColumnStatus,
    position: number,
  ): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET column_status = $1, position = $2, updated_at = $3 WHERE id = $4`,
      [columnStatus, position, new Date().toISOString(), taskId],
    );
  },

  async moveToKanban(input: MoveToKanbanInput): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET role_id = $1, column_status = $2, position = $3,
              moved_to_board = TRUE, updated_at = $4
       WHERE id = $5`,
      [input.roleId, input.columnStatus, input.position, new Date().toISOString(), input.taskId],
    );
  },

  async updateTaskText(taskId: string, text: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET text = $1, updated_at = $2 WHERE id = $3`,
      [text, new Date().toISOString(), taskId],
    );
  },

  async updateEstimatedMin(taskId: string, estimatedMin: number | null): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET estimated_min = $1, updated_at = $2 WHERE id = $3`,
      [estimatedMin, new Date().toISOString(), taskId],
    );
  },

  async linkQuarterGoal(taskId: string, quarterGoalId: string | null): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET quarter_goal_id = $1, updated_at = $2 WHERE id = $3`,
      [quarterGoalId, new Date().toISOString(), taskId],
    );
  },

  async clearInbox(): Promise<void> {
    const db = await getDb();
    const now = new Date().toISOString();
    // Soft-delete unprocessed inbox tasks (not moved to board)
    await db.execute(
      `UPDATE tasks SET is_deleted = TRUE, updated_at = $1
       WHERE is_deleted = FALSE AND moved_to_board = FALSE AND role_id IS NULL`,
      [now],
    );
  },

  async updateTaskNotes(taskId: string, notes: string | null): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET notes = $1, updated_at = $2 WHERE id = $3`,
      [notes, new Date().toISOString(), taskId],
    );
  },

  async getTaskNotes(taskId: string): Promise<string | null> {
    const db = await getDb();
    const rows = await db.select<{ notes: string | null }[]>(
      `SELECT notes FROM tasks WHERE id = $1`,
      [taskId],
    );
    return rows[0]?.notes ?? null;
  },

  async changeRole(taskId: string, roleId: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET role_id = $1, updated_at = $2 WHERE id = $3`,
      [roleId, new Date().toISOString(), taskId],
    );
  },

  async clearDoneTasks(roleId: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE tasks SET is_deleted = TRUE, updated_at = $1
       WHERE role_id = $2 AND column_status = 'done' AND is_deleted = FALSE`,
      [new Date().toISOString(), roleId],
    );
  },
};

// --- Role Queries ---

export const roleQueries = {
  async getRoles(): Promise<Role[]> {
    const db = await getDb();
    return db.select<Role[]>(
      `SELECT id, name, color, position FROM roles ORDER BY position ASC`,
    );
  },

  async createRole(name: string, color: string, position: number): Promise<Role> {
    const db = await getDb();
    const id = crypto.randomUUID();
    await db.execute(
      `INSERT INTO roles (id, name, color, position) VALUES ($1, $2, $3, $4)`,
      [id, name, color, position],
    );
    return { id, name, color, position };
  },

  async updateRole(id: string, name: string, color: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE roles SET name = $1, color = $2 WHERE id = $3`,
      [name, color, id],
    );
  },

  async deleteRole(id: string): Promise<void> {
    const db = await getDb();
    // Manual cascade: nullify references before delete
    // (FK ON DELETE SET NULL is defined but wasn't enforced historically)
    await db.execute(`UPDATE tasks SET role_id = NULL WHERE role_id = $1`, [id]);
    await db.execute(`UPDATE time_blocks SET role_id = NULL WHERE role_id = $1`, [id]);
    await db.execute(`DELETE FROM roles WHERE id = $1`, [id]);
  },

  async seedDefaultRoles(): Promise<void> {
    const db = await getDb();
    const existing = await db.select<{ count: number }[]>(
      `SELECT COUNT(*) as count FROM roles`,
    );
    if ((existing[0]?.count ?? 0) > 0) return;

    const defaults = [
      { name: "Work", color: "#3B82F6", position: 0 },
      { name: "Side Project", color: "#22C55E", position: 1 },
      { name: "Life", color: "#F97316", position: 2 },
    ];
    for (const role of defaults) {
      await db.execute(
        `INSERT INTO roles (id, name, color, position) VALUES ($1, $2, $3, $4)`,
        [crypto.randomUUID(), role.name, role.color, role.position],
      );
    }
  },
};

// --- TimeBlock Queries ---

export const timeBlockQueries = {
  async getByDate(date: string): Promise<TimeBlock[]> {
    const db = await getDb();
    return db.select<TimeBlock[]>(
      `SELECT id, task_id AS taskId, date, start_time AS startTime,
              end_time AS endTime, label, role_id AS roleId
       FROM time_blocks
       WHERE date = $1
       ORDER BY start_time ASC`,
      [date],
    );
  },

  async create(input: CreateTimeBlockInput): Promise<TimeBlock> {
    const db = await getDb();
    const id = crypto.randomUUID();
    await db.execute(
      `INSERT INTO time_blocks (id, task_id, date, start_time, end_time, label, role_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, input.taskId ?? null, input.date, input.startTime, input.endTime,
       input.label ?? null, input.roleId ?? null],
    );
    return {
      id,
      taskId: input.taskId ?? null,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
      label: input.label ?? null,
      roleId: input.roleId ?? null,
    };
  },

  async update(
    id: string,
    input: Partial<CreateTimeBlockInput>,
  ): Promise<void> {
    const db = await getDb();
    const sets: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (input.taskId !== undefined) { sets.push(`task_id = $${idx++}`); params.push(input.taskId); }
    if (input.date !== undefined) { sets.push(`date = $${idx++}`); params.push(input.date); }
    if (input.startTime !== undefined) { sets.push(`start_time = $${idx++}`); params.push(input.startTime); }
    if (input.endTime !== undefined) { sets.push(`end_time = $${idx++}`); params.push(input.endTime); }
    if (input.label !== undefined) { sets.push(`label = $${idx++}`); params.push(input.label); }
    if (input.roleId !== undefined) { sets.push(`role_id = $${idx++}`); params.push(input.roleId); }

    if (sets.length === 0) return;
    params.push(id);
    await db.execute(
      `UPDATE time_blocks SET ${sets.join(", ")} WHERE id = $${idx}`,
      params,
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDb();
    await db.execute(`DELETE FROM time_blocks WHERE id = $1`, [id]);
  },

  async updateTimes(id: string, startTime: string, endTime: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE time_blocks SET start_time = $1, end_time = $2 WHERE id = $3`,
      [startTime, endTime, id],
    );
  },

  async getByTaskId(taskId: string): Promise<TimeBlock[]> {
    const db = await getDb();
    return db.select<TimeBlock[]>(
      `SELECT id, task_id AS taskId, date, start_time AS startTime,
              end_time AS endTime, label, role_id AS roleId
       FROM time_blocks
       WHERE task_id = $1`,
      [taskId],
    );
  },

  async updateRoleByTaskId(taskId: string, roleId: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE time_blocks SET role_id = $1 WHERE task_id = $2`,
      [roleId, taskId],
    );
  },

  async deleteByTaskId(taskId: string): Promise<void> {
    const db = await getDb();
    await db.execute(`DELETE FROM time_blocks WHERE task_id = $1`, [taskId]);
  },

  // Delete time blocks for all done tasks in a role (must run before soft-delete)
  async deleteByDoneTasksInRole(roleId: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `DELETE FROM time_blocks WHERE task_id IN (
        SELECT id FROM tasks WHERE role_id = $1 AND column_status = 'done' AND is_deleted = FALSE
      )`,
      [roleId],
    );
  },

  async getAllScheduledTaskIds(): Promise<string[]> {
    const db = await getDb();
    const rows = await db.select<{ taskId: string }[]>(
      `SELECT DISTINCT task_id AS taskId FROM time_blocks WHERE task_id IS NOT NULL`,
    );
    return rows.map((r) => r.taskId);
  },
};

// --- WeeklyPlan Queries ---

export const weeklyPlanQueries = {
  async getCurrent(weekStart: string): Promise<WeeklyPlan | null> {
    const db = await getDb();
    const rows = await db.select<WeeklyPlan[]>(
      `SELECT id, week_start AS weekStart, content,
              created_at AS createdAt, updated_at AS updatedAt
       FROM weekly_plans
       WHERE week_start = $1`,
      [weekStart],
    );
    return rows[0] ?? null;
  },

  async getByWeekStart(weekStart: string): Promise<WeeklyPlan | null> {
    return this.getCurrent(weekStart);
  },

  async getAll(): Promise<WeeklyPlan[]> {
    const db = await getDb();
    return db.select<WeeklyPlan[]>(
      `SELECT id, week_start AS weekStart, content,
              created_at AS createdAt, updated_at AS updatedAt
       FROM weekly_plans
       ORDER BY week_start DESC`,
    );
  },

  async create(weekStart: string, content: string): Promise<WeeklyPlan> {
    const db = await getDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.execute(
      `INSERT INTO weekly_plans (id, week_start, content, created_at)
       VALUES ($1, $2, $3, $4)`,
      [id, weekStart, content, now],
    );
    return { id, weekStart, content, createdAt: now, updatedAt: null };
  },

  async updateContent(id: string, content: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE weekly_plans SET content = $1, updated_at = $2 WHERE id = $3`,
      [content, new Date().toISOString(), id],
    );
  },
};

// --- TaskMention Queries ---

export const taskMentionQueries = {
  async getByTask(taskId: string): Promise<(TaskMention & { weekStart: string })[]> {
    const db = await getDb();
    return db.select<(TaskMention & { weekStart: string })[]>(
      `SELECT tm.id, tm.task_id AS taskId, tm.weekly_plan_id AS weeklyPlanId,
              tm.created_at AS createdAt, wp.week_start AS weekStart
       FROM task_mentions tm
       JOIN weekly_plans wp ON tm.weekly_plan_id = wp.id
       WHERE tm.task_id = $1
       ORDER BY wp.week_start DESC`,
      [taskId],
    );
  },

  async getAllMentionMap(): Promise<Map<string, string[]>> {
    const db = await getDb();
    const rows = await db.select<{ taskId: string; weekStart: string }[]>(
      `SELECT tm.task_id AS taskId, wp.week_start AS weekStart
       FROM task_mentions tm
       JOIN weekly_plans wp ON tm.weekly_plan_id = wp.id
       ORDER BY wp.week_start DESC`,
    );
    const map = new Map<string, string[]>();
    for (const row of rows) {
      const existing = map.get(row.taskId);
      if (existing) {
        existing.push(row.weekStart);
      } else {
        map.set(row.taskId, [row.weekStart]);
      }
    }
    return map;
  },

  async syncMentions(weeklyPlanId: string, taskIds: string[]): Promise<void> {
    const db = await getDb();
    // Get existing mentions for this plan
    const existing = await db.select<{ taskId: string }[]>(
      `SELECT task_id AS taskId FROM task_mentions WHERE weekly_plan_id = $1`,
      [weeklyPlanId],
    );
    const existingSet = new Set(existing.map((e) => e.taskId));
    const newSet = new Set(taskIds);

    // Delete removed mentions
    for (const taskId of existingSet) {
      if (!newSet.has(taskId)) {
        await db.execute(
          `DELETE FROM task_mentions WHERE weekly_plan_id = $1 AND task_id = $2`,
          [weeklyPlanId, taskId],
        );
      }
    }

    // Add new mentions
    for (const taskId of newSet) {
      if (!existingSet.has(taskId)) {
        await db.execute(
          `INSERT INTO task_mentions (id, task_id, weekly_plan_id) VALUES ($1, $2, $3)`,
          [crypto.randomUUID(), taskId, weeklyPlanId],
        );
      }
    }
  },
};

// --- QuarterGoal Queries ---

export const quarterGoalQueries = {
  async getCurrentQuarter(year: number, quarter: number): Promise<QuarterGoal[]> {
    const db = await getDb();
    return db.select<QuarterGoal[]>(
      `SELECT id, year, quarter, title, description, progress, position
       FROM quarter_goals
       WHERE year = $1 AND quarter = $2
       ORDER BY position ASC`,
      [year, quarter],
    );
  },

  async getByYear(year: number): Promise<QuarterGoal[]> {
    const db = await getDb();
    return db.select<QuarterGoal[]>(
      `SELECT id, year, quarter, title, description, progress, position
       FROM quarter_goals
       WHERE year = $1
       ORDER BY quarter ASC, position ASC`,
      [year],
    );
  },

  async getAll(): Promise<QuarterGoal[]> {
    const db = await getDb();
    return db.select<QuarterGoal[]>(
      `SELECT id, year, quarter, title, description, progress, position
       FROM quarter_goals
       ORDER BY year DESC, quarter DESC, position ASC`,
    );
  },

  async create(input: CreateQuarterGoalInput, position: number): Promise<QuarterGoal> {
    const db = await getDb();
    const id = crypto.randomUUID();
    await db.execute(
      `INSERT INTO quarter_goals (id, year, quarter, title, description, position)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, input.year, input.quarter, input.title, input.description ?? null, position],
    );
    return {
      id,
      year: input.year,
      quarter: input.quarter,
      title: input.title,
      description: input.description ?? null,
      progress: 0,
      position,
    };
  },

  async update(
    id: string,
    fields: { title?: string; description?: string; progress?: number },
  ): Promise<void> {
    const db = await getDb();
    const sets: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (fields.title !== undefined) { sets.push(`title = $${idx++}`); params.push(fields.title); }
    if (fields.description !== undefined) { sets.push(`description = $${idx++}`); params.push(fields.description); }
    if (fields.progress !== undefined) { sets.push(`progress = $${idx++}`); params.push(fields.progress); }

    if (sets.length === 0) return;
    params.push(id);
    await db.execute(
      `UPDATE quarter_goals SET ${sets.join(", ")} WHERE id = $${idx}`,
      params,
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDb();
    // Manual cascade: nullify task references before delete
    await db.execute(`UPDATE tasks SET quarter_goal_id = NULL WHERE quarter_goal_id = $1`, [id]);
    await db.execute(`DELETE FROM quarter_goals WHERE id = $1`, [id]);
  },
};

// --- WorkingMemory Queries ---

export const workingMemoryQueries = {
  async get(): Promise<WorkingMemory> {
    const db = await getDb();
    const rows = await db.select<WorkingMemory[]>(
      `SELECT id, content, updated_at AS updatedAt FROM working_memory WHERE id = 'singleton'`,
    );
    return rows[0] ?? { id: "singleton", content: "", updatedAt: null };
  },

  async update(content: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `UPDATE working_memory SET content = $1, updated_at = $2 WHERE id = 'singleton'`,
      [content, new Date().toISOString()],
    );
  },
};

// --- Settings Queries ---

export const settingsQueries = {
  async getAll(): Promise<Record<string, string>> {
    const db = await getDb();
    const rows = await db.select<{ key: string; value: string }[]>(
      `SELECT key, value FROM settings`,
    );
    const result: Record<string, string> = {};
    for (const row of rows) {
      result[row.key] = row.value;
    }
    return result;
  },

  async get(key: string): Promise<string | null> {
    const db = await getDb();
    const rows = await db.select<{ value: string }[]>(
      `SELECT value FROM settings WHERE key = $1`,
      [key],
    );
    return rows[0]?.value ?? null;
  },

  async set(key: string, value: string): Promise<void> {
    const db = await getDb();
    await db.execute(
      `INSERT OR REPLACE INTO settings (key, value) VALUES ($1, $2)`,
      [key, value],
    );
  },
};

// --- ShutdownLog Queries ---

export const shutdownLogQueries = {
  async create(log: Omit<ShutdownLog, "id">): Promise<ShutdownLog> {
    const db = await getDb();
    const id = crypto.randomUUID();
    await db.execute(
      `INSERT INTO shutdown_logs (id, date, completed_at, inbox_cleared, tomorrow_planned, working_memory_cleared)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, log.date, log.completedAt, log.inboxCleared, log.tomorrowPlanned, log.workingMemoryCleared],
    );
    return { id, ...log };
  },

  async getByDate(date: string): Promise<ShutdownLog | null> {
    const db = await getDb();
    const rows = await db.select<ShutdownLog[]>(
      `SELECT id, date, completed_at AS completedAt,
              inbox_cleared AS inboxCleared, tomorrow_planned AS tomorrowPlanned,
              working_memory_cleared AS workingMemoryCleared
       FROM shutdown_logs
       WHERE date = $1`,
      [date],
    );
    return rows[0] ?? null;
  },
};
