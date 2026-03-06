import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";

let firedToday = "";

async function ensurePermission(): Promise<boolean> {
  let granted = await isPermissionGranted();
  if (!granted) {
    const result = await requestPermission();
    granted = result === "granted";
  }
  return granted;
}

export function startShutdownReminder(
  getRemindTime: () => string,
): () => void {
  // Request permission on startup
  ensurePermission().catch(() => {});

  const intervalId = setInterval(async () => {
    const remindTime = getRemindTime();
    if (!remindTime) return;

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
    const today = now.toISOString().slice(0, 10);

    // Fire once per day when the time matches (>= to avoid skipping if interval misses exact minute)
    if (currentTime >= remindTime && firedToday !== today) {
      firedToday = today;
      const granted = await ensurePermission();
      if (granted) {
        sendNotification({
          title: "TriC - Shutdown Reminder",
          body: "Time to start your shutdown routine!",
        });
      }
    }
  }, 60_000);

  return () => clearInterval(intervalId);
}
