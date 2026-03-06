import {
  register,
  unregister,
} from "@tauri-apps/plugin-global-shortcut";

let currentInboxShortcut = "CommandOrControl+Shift+1";
let currentWmShortcut = "CommandOrControl+Shift+2";

export async function registerInboxShortcut(
  callback: () => void,
  shortcut?: string,
): Promise<void> {
  const key = shortcut ?? currentInboxShortcut;
  currentInboxShortcut = key;
  try {
    // Try unregister first (ignore error if not registered)
    try { await unregister(key); } catch { /* noop */ }
    await register(key, (event) => {
      if (event.state === "Pressed") {
        callback();
      }
    });
    console.log(`[GlobalShortcut] Registered inbox shortcut: ${key}`);
  } catch (err) {
    console.error(`[GlobalShortcut] Failed to register inbox shortcut (${key}):`, err);
  }
}

export async function unregisterInboxShortcut(): Promise<void> {
  try {
    await unregister(currentInboxShortcut);
  } catch {
    // Not registered — ignore
  }
}

export async function registerWmShortcut(
  callback: () => void,
  shortcut?: string,
): Promise<void> {
  const key = shortcut ?? currentWmShortcut;
  currentWmShortcut = key;
  try {
    // Try unregister first (ignore error if not registered)
    try { await unregister(key); } catch { /* noop */ }
    await register(key, (event) => {
      if (event.state === "Pressed") {
        callback();
      }
    });
    console.log(`[GlobalShortcut] Registered WM shortcut: ${key}`);
  } catch (err) {
    console.error(`[GlobalShortcut] Failed to register WM shortcut (${key}):`, err);
  }
}

export async function unregisterWmShortcut(): Promise<void> {
  try {
    await unregister(currentWmShortcut);
  } catch {
    // Not registered — ignore
  }
}

export async function reRegisterInboxShortcut(
  newShortcut: string,
  callback: () => void,
): Promise<void> {
  await unregisterInboxShortcut();
  await registerInboxShortcut(callback, newShortcut);
}

export async function reRegisterWmShortcut(
  newShortcut: string,
  callback: () => void,
): Promise<void> {
  await unregisterWmShortcut();
  await registerWmShortcut(callback, newShortcut);
}
