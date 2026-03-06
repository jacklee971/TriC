CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('timeblock_start_hour', '9'),
  ('timeblock_end_hour', '18'),
  ('inbox_shortcut', 'CommandOrControl+Shift+I'),
  ('shutdown_remind_time', '');
