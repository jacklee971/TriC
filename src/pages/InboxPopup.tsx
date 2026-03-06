import { useEffect, useCallback } from "react";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { InboxInput } from "@/features/inbox/InboxInput";
import { InboxItem } from "@/features/inbox/InboxItem";
import { useTaskStore } from "@/stores/taskStore";
import { getDb } from "@/lib/database";
import { emitTaskAdded, emitTaskDeleted, listenTaskAdded, listenTaskDeleted, listenTaskToggled } from "@/lib/events";

export function InboxPopup() {
  const tasks = useTaskStore((s) => s.inboxTasks);
  const isLoaded = useTaskStore((s) => s.isLoaded);
  const addInboxTask = useTaskStore((s) => s.addInboxTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const init = useTaskStore((s) => s.init);

  // Initialize DB and store for popup window
  useEffect(() => {
    async function initPopup() {
      await getDb();
      if (!isLoaded) {
        await init();
      }
    }
    initPopup();
  }, [isLoaded, init]);

  // Listen for cross-window events to refresh inbox
  useEffect(() => {
    if (!isLoaded) return;

    let cancelled = false;
    let unlisteners: (() => void)[] = [];

    async function setup() {
      const u1 = await listenTaskAdded(() => {
        useTaskStore.getState().refreshInbox();
      });
      const u2 = await listenTaskDeleted(() => {
        useTaskStore.getState().refreshInbox();
      });
      const u3 = await listenTaskToggled(() => {
        useTaskStore.getState().refreshInbox();
      });
      if (cancelled) {
        u1(); u2(); u3();
        return;
      }
      unlisteners = [u1, u2, u3];
    }

    setup();
    return () => {
      cancelled = true;
      unlisteners.forEach((fn) => fn());
    };
  }, [isLoaded]);

  // Esc key to hide popup
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        getCurrentWebviewWindow().hide();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Auto-hide on focus out (debounced to avoid race with show+setFocus)
  useEffect(() => {
    const appWindow = getCurrentWebviewWindow();
    let unlisten: (() => void) | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    appWindow.onFocusChanged(({ payload: focused }) => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      if (!focused) {
        hideTimer = setTimeout(() => appWindow.hide(), 150);
      }
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      unlisten?.();
    };
  }, []);

  const handleAdd = useCallback(
    async (text: string) => {
      const task = await addInboxTask(text);
      emitTaskAdded({ taskId: task.id, text: task.text });
    },
    [addInboxTask],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteTask(id);
      emitTaskDeleted({ taskId: id });
    },
    [deleteTask],
  );

  // Show only the 5 most recent tasks
  const recentTasks = tasks.slice(0, 5);

  return (
    <div className="flex h-screen flex-col bg-background p-4">
      <h2 className="mb-3 text-sm font-semibold text-foreground">
        Quick Inbox
      </h2>
      <InboxInput onAdd={handleAdd} />
      <div className="mt-3 flex flex-col gap-0.5">
        {recentTasks.map((task) => (
          <InboxItem
            key={task.id}
            task={task}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </div>
  );
}
