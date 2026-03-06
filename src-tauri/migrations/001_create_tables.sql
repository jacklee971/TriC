-- TriC 초기 테이블 생성
-- FK 참조 순서: roles, quarter_goals → tasks → time_blocks, weekly_plans → task_mentions

-- 역할
CREATE TABLE IF NOT EXISTS roles (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  color     TEXT NOT NULL,
  position  REAL
);

-- 분기 목표
CREATE TABLE IF NOT EXISTS quarter_goals (
  id          TEXT PRIMARY KEY,
  year        INTEGER NOT NULL,
  quarter     INTEGER NOT NULL CHECK(quarter BETWEEN 1 AND 4),
  title       TEXT NOT NULL,
  description TEXT,
  status      TEXT CHECK(status IN ('active', 'completed', 'paused')) DEFAULT 'active',
  position    REAL
);

-- 태스크 (인박스 + 칸반 카드)
CREATE TABLE IF NOT EXISTS tasks (
  id              TEXT PRIMARY KEY,
  text            TEXT NOT NULL,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME,
  completed_at    DATETIME,
  role_id         TEXT REFERENCES roles(id) ON DELETE SET NULL,
  column_status   TEXT CHECK(column_status IN ('backlog', 'this_week', 'in_progress', 'done')),
  position        REAL,
  estimated_min   INTEGER,
  quarter_goal_id TEXT REFERENCES quarter_goals(id) ON DELETE SET NULL,
  is_deleted      BOOLEAN DEFAULT FALSE
);

-- 타임블록
CREATE TABLE IF NOT EXISTS time_blocks (
  id          TEXT PRIMARY KEY,
  task_id     TEXT REFERENCES tasks(id),
  date        DATE NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  label       TEXT,
  role_id     TEXT REFERENCES roles(id)
);

-- 주간 플래닝
CREATE TABLE IF NOT EXISTS weekly_plans (
  id          TEXT PRIMARY KEY,
  week_start  DATE NOT NULL UNIQUE,
  content     TEXT NOT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME
);

-- 태스크 멘션 (역추적용)
CREATE TABLE IF NOT EXISTS task_mentions (
  id              TEXT PRIMARY KEY,
  task_id         TEXT REFERENCES tasks(id),
  weekly_plan_id  TEXT REFERENCES weekly_plans(id),
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 워킹 메모리 (싱글톤)
CREATE TABLE IF NOT EXISTS working_memory (
  id          TEXT PRIMARY KEY DEFAULT 'singleton',
  content     TEXT NOT NULL DEFAULT '',
  updated_at  DATETIME
);

-- Shutdown 기록
CREATE TABLE IF NOT EXISTS shutdown_logs (
  id                      TEXT PRIMARY KEY,
  date                    DATE NOT NULL,
  completed_at            DATETIME NOT NULL,
  inbox_cleared           BOOLEAN DEFAULT FALSE,
  tomorrow_planned        BOOLEAN DEFAULT FALSE,
  working_memory_cleared  BOOLEAN DEFAULT FALSE
);

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_tasks_role_column ON tasks(role_id, column_status, is_deleted);
CREATE INDEX IF NOT EXISTS idx_tasks_inbox ON tasks(is_deleted, role_id) WHERE role_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_time_blocks_date ON time_blocks(date, task_id);
CREATE INDEX IF NOT EXISTS idx_task_mentions_task ON task_mentions(task_id, weekly_plan_id);

-- 워킹 메모리 싱글톤 초기 레코드
INSERT OR IGNORE INTO working_memory (id, content) VALUES ('singleton', '');
