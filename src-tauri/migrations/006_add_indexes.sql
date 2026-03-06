-- Add missing indexes for performance
CREATE INDEX IF NOT EXISTS idx_time_blocks_task ON time_blocks(task_id);
CREATE INDEX IF NOT EXISTS idx_quarter_goals_period ON quarter_goals(year, quarter);
CREATE INDEX IF NOT EXISTS idx_shutdown_logs_date ON shutdown_logs(date);
