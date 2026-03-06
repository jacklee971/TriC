import { WebviewWindow } from "@tauri-apps/api/webviewWindow";

export async function toggleInboxPopup(): Promise<void> {
  try {
    const popup = await WebviewWindow.getByLabel("inbox-popup");
    if (!popup) {
      console.error("[PopupWindow] inbox-popup window not found");
      return;
    }

    const visible = await popup.isVisible();
    if (visible) {
      await popup.hide();
    } else {
      await popup.center();
      await popup.show();
      await popup.setFocus();
    }
  } catch (err) {
    console.error("[PopupWindow] Failed to toggle inbox popup:", err);
  }
}

export async function hideInboxPopup(): Promise<void> {
  try {
    const popup = await WebviewWindow.getByLabel("inbox-popup");
    if (popup) {
      await popup.hide();
    }
  } catch (err) {
    console.error("[PopupWindow] Failed to hide inbox popup:", err);
  }
}

export async function toggleWmPopup(): Promise<void> {
  try {
    const popup = await WebviewWindow.getByLabel("wm-popup");
    if (!popup) {
      console.error("[PopupWindow] wm-popup window not found");
      return;
    }

    const visible = await popup.isVisible();
    if (visible) {
      await popup.hide();
    } else {
      await popup.center();
      await popup.show();
      await popup.setFocus();
    }
  } catch (err) {
    console.error("[PopupWindow] Failed to toggle wm popup:", err);
  }
}

export async function hideWmPopup(): Promise<void> {
  try {
    const popup = await WebviewWindow.getByLabel("wm-popup");
    if (popup) {
      await popup.hide();
    }
  } catch (err) {
    console.error("[PopupWindow] Failed to hide wm popup:", err);
  }
}
