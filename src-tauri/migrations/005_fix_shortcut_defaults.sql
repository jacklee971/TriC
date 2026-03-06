-- Fix inbox_shortcut default from Shift+I (alpha) to Shift+1 (numeric)
UPDATE settings SET value = 'CommandOrControl+Shift+1' WHERE key = 'inbox_shortcut' AND value = 'CommandOrControl+Shift+I';

-- Add wm_shortcut if not exists
INSERT OR IGNORE INTO settings (key, value) VALUES ('wm_shortcut', 'CommandOrControl+Shift+2');
