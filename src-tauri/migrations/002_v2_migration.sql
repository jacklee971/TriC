-- v2 Migration: column_status values, quarter_goals progress, moved_to_board, ON DELETE SET NULL

-- 1. Migrate tasks: column_status value changes + add moved_to_board
CREATE TABLE tasks_v2 (
  id              TEXT PRIMARY KEY,
  text            TEXT NOT NULL,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME,
  completed_at    DATETIME,
  role_id         TEXT REFERENCES roles(id) ON DELETE SET NULL,
  column_status   TEXT CHECK(column_status IN ('to_be_processed', 'waiting', 'in_progress', 'done')),
  position        REAL,
  estimated_min   INTEGER,
  quarter_goal_id TEXT REFERENCES quarter_goals(id) ON DELETE SET NULL,
  is_deleted      BOOLEAN DEFAULT FALSE,
  moved_to_board  BOOLEAN DEFAULT FALSE
);

INSERT INTO tasks_v2 (id, text, created_at, updated_at, completed_at, role_id,
  column_status, position, estimated_min, quarter_goal_id, is_deleted, moved_to_board)
SELECT id, text, created_at, updated_at, completed_at, role_id,
  CASE column_status
    WHEN 'backlog' THEN 'to_be_processed'
    WHEN 'this_week' THEN 'waiting'
    ELSE column_status
  END,
  position, estimated_min, quarter_goal_id, is_deleted,
  CASE WHEN role_id IS NOT NULL THEN TRUE ELSE FALSE END
FROM tasks;

DROP TABLE tasks;
ALTER TABLE tasks_v2 RENAME TO tasks;

-- 2. Migrate quarter_goals: status -> progress
CREATE TABLE quarter_goals_v2 (
  id          TEXT PRIMARY KEY,
  year        INTEGER NOT NULL,
  quarter     INTEGER NOT NULL CHECK(quarter BETWEEN 1 AND 4),
  title       TEXT NOT NULL,
  description TEXT,
  progress    INTEGER CHECK(progress BETWEEN 0 AND 100) DEFAULT 0,
  position    REAL
);

INSERT INTO quarter_goals_v2 (id, year, quarter, title, description, progress, position)
SELECT id, year, quarter, title, description,
  CASE status
    WHEN 'completed' THEN 100
    WHEN 'active' THEN 50
    WHEN 'paused' THEN 0
    ELSE 0
  END,
  position
FROM quarter_goals;

DROP TABLE quarter_goals;
ALTER TABLE quarter_goals_v2 RENAME TO quarter_goals;

-- 3. Migrate time_blocks: add ON DELETE SET NULL for role_id
CREATE TABLE time_blocks_v2 (
  id          TEXT PRIMARY KEY,
  task_id     TEXT REFERENCES tasks(id) ON DELETE SET NULL,
  date        DATE NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  label       TEXT,
  role_id     TEXT REFERENCES roles(id) ON DELETE SET NULL
);

INSERT INTO time_blocks_v2 (id, task_id, date, start_time, end_time, label, role_id)
SELECT id, task_id, date, start_time, end_time, label, role_id
FROM time_blocks;

DROP TABLE time_blocks;
ALTER TABLE time_blocks_v2 RENAME TO time_blocks;

-- 4. Recreate indexes
CREATE INDEX IF NOT EXISTS idx_tasks_role_column ON tasks(role_id, column_status, is_deleted);
CREATE INDEX IF NOT EXISTS idx_tasks_inbox ON tasks(is_deleted, role_id) WHERE role_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_moved ON tasks(moved_to_board, is_deleted) WHERE moved_to_board = FALSE;
CREATE INDEX IF NOT EXISTS idx_time_blocks_date ON time_blocks(date, task_id);
