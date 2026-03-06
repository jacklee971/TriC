import { invoke } from "@tauri-apps/api/core";
import { save, open } from "@tauri-apps/plugin-dialog";
import { toast } from "sonner";
import { getDb } from "@/lib/database";

export async function exportDatabase(): Promise<void> {
  const destPath = await save({
    title: "Export Database",
    defaultPath: "tric-backup.db",
    filters: [{ name: "SQLite Database", extensions: ["db"] }],
  });
  if (!destPath) return;

  try {
    // Flush WAL to main database file before file-level copy
    const db = await getDb();
    await db.execute("PRAGMA wal_checkpoint(TRUNCATE)");
    await invoke("export_database", { destPath });
    toast.success("Database exported successfully");
  } catch (err) {
    toast.error(`Export failed: ${err}`);
  }
}

export async function importDatabase(): Promise<void> {
  const srcPath = await open({
    title: "Import Database",
    filters: [{ name: "SQLite Database", extensions: ["db"] }],
    multiple: false,
  });
  if (!srcPath) return;

  try {
    await invoke("import_database", { srcPath });
    toast.success("Database imported. Please restart the app.");
  } catch (err) {
    toast.error(`Import failed: ${err}`);
  }
}
