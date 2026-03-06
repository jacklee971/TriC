import { useEffect, useRef } from "react";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { WorkingMemoryEditor } from "@/features/working-memory/WorkingMemoryEditor";
import { useWorkingMemoryStore } from "@/stores/workingMemoryStore";
import { getDb } from "@/lib/database";
import {
  emitWmContentUpdated,
  listenWmContentUpdated,
} from "@/lib/events";

export function WmPopup() {
  const content = useWorkingMemoryStore((s) => s.content);
  const reload = useWorkingMemoryStore((s) => s.reload);
  const updateContent = useWorkingMemoryStore((s) => s.updateContent);
  const flushAndGetContent = useWorkingMemoryStore(
    (s) => s.flushAndGetContent,
  );
  const setContentFromEvent = useWorkingMemoryStore(
    (s) => s.setContentFromEvent,
  );

  // Initialize DB and always reload latest content
  useEffect(() => {
    async function initPopup() {
      await getDb();
      await reload();
    }
    initPopup();
  }, [reload]);

  // Listen for cross-window content updates
  useEffect(() => {
    let unlisten: (() => void) | undefined;

    listenWmContentUpdated(({ content: newContent }) => {
      setContentFromEvent(newContent);
    }).then((fn) => {
      unlisten = fn;
    });

    return () => unlisten?.();
  }, [setContentFromEvent]);

  // Flush + emit helper for closing the popup
  async function flushAndClose() {
    const latest = await flushAndGetContent();
    await emitWmContentUpdated({ content: latest });
    await getCurrentWebviewWindow().hide();
  }

  // Ref to always access latest flushAndClose without stale closures
  const flushAndCloseRef = useRef(flushAndClose);
  flushAndCloseRef.current = flushAndClose;

  // Esc key to flush, emit, and hide popup
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        flushAndCloseRef.current();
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
        hideTimer = setTimeout(() => flushAndCloseRef.current(), 150);
      }
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      unlisten?.();
    };
  }, []);

  return (
    <div className="flex h-screen flex-col bg-background p-4">
      <WorkingMemoryEditor
        initialContent={content}
        onChange={updateContent}
      />
    </div>
  );
}
