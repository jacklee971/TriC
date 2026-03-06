import { emit, listen, type UnlistenFn } from "@tauri-apps/api/event";

// Event constants
export const INBOX_TASK_ADDED = "inbox:task-added";
export const INBOX_TASK_TOGGLED = "inbox:task-toggled";
export const INBOX_TASK_DELETED = "inbox:task-deleted";

// Payload types
interface TaskAddedPayload {
  taskId: string;
  text: string;
}

interface TaskToggledPayload {
  taskId: string;
}

interface TaskDeletedPayload {
  taskId: string;
}

// Emit functions
export async function emitTaskAdded(payload: TaskAddedPayload): Promise<void> {
  await emit(INBOX_TASK_ADDED, payload);
}

export async function emitTaskToggled(payload: TaskToggledPayload): Promise<void> {
  await emit(INBOX_TASK_TOGGLED, payload);
}

export async function emitTaskDeleted(payload: TaskDeletedPayload): Promise<void> {
  await emit(INBOX_TASK_DELETED, payload);
}

// Listen functions
export function listenTaskAdded(
  handler: (payload: TaskAddedPayload) => void,
): Promise<UnlistenFn> {
  return listen<TaskAddedPayload>(INBOX_TASK_ADDED, (event) => {
    handler(event.payload);
  });
}

export function listenTaskToggled(
  handler: (payload: TaskToggledPayload) => void,
): Promise<UnlistenFn> {
  return listen<TaskToggledPayload>(INBOX_TASK_TOGGLED, (event) => {
    handler(event.payload);
  });
}

export function listenTaskDeleted(
  handler: (payload: TaskDeletedPayload) => void,
): Promise<UnlistenFn> {
  return listen<TaskDeletedPayload>(INBOX_TASK_DELETED, (event) => {
    handler(event.payload);
  });
}

// --- Working Memory cross-window events ---

export const WM_CONTENT_UPDATED = "wm:content-updated";

interface WmContentUpdatedPayload {
  content: string;
}

export async function emitWmContentUpdated(
  payload: WmContentUpdatedPayload,
): Promise<void> {
  await emit(WM_CONTENT_UPDATED, payload);
}

export function listenWmContentUpdated(
  handler: (payload: WmContentUpdatedPayload) => void,
): Promise<UnlistenFn> {
  return listen<WmContentUpdatedPayload>(WM_CONTENT_UPDATED, (event) => {
    handler(event.payload);
  });
}
