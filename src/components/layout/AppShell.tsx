import { useEffect, Suspense, lazy } from "react";
import { Toaster } from "sonner";
import { useAppStore } from "@/stores/appStore";
import { useTaskStore } from "@/stores/taskStore";
import { useRoleStore } from "@/stores/roleStore";
import { useTimeBlockStore } from "@/stores/timeBlockStore";
import { useWeeklyPlanStore } from "@/stores/weeklyPlanStore";
import { useQuarterGoalStore } from "@/stores/quarterGoalStore";
import { useWorkingMemoryStore } from "@/stores/workingMemoryStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { getDb, roleQueries } from "@/lib/database";
import { registerInboxShortcut, unregisterInboxShortcut, registerWmShortcut, unregisterWmShortcut, reRegisterInboxShortcut, reRegisterWmShortcut } from "@/lib/globalShortcut";
import { toggleInboxPopup, toggleWmPopup } from "@/lib/popupWindow";
import { emitWmContentUpdated } from "@/lib/events";
import { listenTaskAdded, listenTaskToggled, listenTaskDeleted, listenWmContentUpdated } from "@/lib/events";
import { startShutdownReminder } from "@/lib/shutdownReminder";
import { SideNav } from "./SideNav";
import { ShutdownDialog } from "@/features/shutdown/ShutdownDialog";
import { SettingsDialog } from "@/features/settings/SettingsDialog";

const InboxPage = lazy(() =>
  import("@/pages/InboxPage").then((m) => ({ default: m.InboxPage })),
);
const BoardPage = lazy(() =>
  import("@/pages/BoardPage").then((m) => ({ default: m.BoardPage })),
);

export function AppShell() {
  const activeTab = useAppStore((s) => s.activeTab);
  const isDbInitialized = useAppStore((s) => s.isDbInitialized);
  const setDbInitialized = useAppStore((s) => s.setDbInitialized);

  useEffect(() => {
    let shutdownCleanup: (() => void) | undefined;

    async function initDb() {
      try {
        await getDb();
        await roleQueries.seedDefaultRoles();
        await Promise.all([
          useTaskStore.getState().init(),
          useRoleStore.getState().init(),
          useTimeBlockStore.getState().init(),
          useWeeklyPlanStore.getState().init(),
          useQuarterGoalStore.getState().init(),
          useWorkingMemoryStore.getState().init(),
          useSettingsStore.getState().init(),
        ]);
        setDbInitialized(true);

        // Register global shortcuts using settings values
        const shortcut = useSettingsStore.getState().inboxShortcut;
        await registerInboxShortcut(() => toggleInboxPopup(), shortcut);

        const wmShortcut = useSettingsStore.getState().wmShortcut;
        await registerWmShortcut(async () => {
          // Flush main window's WM content to DB + emit before toggling popup
          const content = await useWorkingMemoryStore.getState().flushAndGetContent();
          await emitWmContentUpdated({ content });
          await toggleWmPopup();
        }, wmShortcut);

        // Start shutdown reminder
        shutdownCleanup = startShutdownReminder(
          () => useSettingsStore.getState().shutdownRemindTime,
        );
      } catch (err) {
        console.error("DB initialization failed:", err);
      }
    }
    initDb();

    return () => {
      unregisterInboxShortcut();
      unregisterWmShortcut();
      shutdownCleanup?.();
    };
  }, [setDbInitialized]);

  // Re-register shortcuts when settings change
  useEffect(() => {
    if (!isDbInitialized) return;

    let prevInbox = useSettingsStore.getState().inboxShortcut;
    let prevWm = useSettingsStore.getState().wmShortcut;

    const unsub = useSettingsStore.subscribe((state) => {
      if (state.inboxShortcut !== prevInbox) {
        prevInbox = state.inboxShortcut;
        reRegisterInboxShortcut(state.inboxShortcut, () => toggleInboxPopup());
      }
      if (state.wmShortcut !== prevWm) {
        prevWm = state.wmShortcut;
        reRegisterWmShortcut(state.wmShortcut, async () => {
          const content = await useWorkingMemoryStore.getState().flushAndGetContent();
          await emitWmContentUpdated({ content });
          await toggleWmPopup();
        });
      }
    });
    return unsub;
  }, [isDbInitialized]);

  // Listen for cross-window events to refresh inbox
  useEffect(() => {
    if (!isDbInitialized) return;

    let cancelled = false;
    let unlisteners: (() => void)[] = [];

    async function setupListeners() {
      const u1 = await listenTaskAdded(() => {
        useTaskStore.getState().refreshInbox();
      });
      const u2 = await listenTaskToggled(() => {
        useTaskStore.getState().refreshInbox();
      });
      const u3 = await listenTaskDeleted(() => {
        useTaskStore.getState().refreshInbox();
      });
      const u4 = await listenWmContentUpdated(({ content }) => {
        useWorkingMemoryStore.getState().setContentFromEvent(content);
      });
      if (cancelled) {
        // Component unmounted before listeners were set up
        u1(); u2(); u3(); u4();
        return;
      }
      unlisteners = [u1, u2, u3, u4];
    }

    setupListeners();
    return () => {
      cancelled = true;
      unlisteners.forEach((fn) => fn());
    };
  }, [isDbInitialized]);

  if (!isDbInitialized) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background text-foreground">
      <SideNav />
      <main className="flex-1 overflow-hidden">
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-muted-foreground">Loading...</p>
            </div>
          }
        >
          {activeTab === "inbox" && <InboxPage />}
          {activeTab === "board" && <BoardPage />}
        </Suspense>
      </main>
      <ShutdownDialog />
      <SettingsDialog />
      <Toaster position="bottom-right" />
    </div>
  );
}
