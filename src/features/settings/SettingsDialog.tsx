import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Download } from "lucide-react";
import { useAppStore } from "@/stores/appStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { exportDatabase } from "@/lib/dbExportImport";

// Generate hour options (0-23)
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  value: String(i),
  label: `${i.toString().padStart(2, "0")}:00`,
}));

/** Convert a keyboard event to a Tauri-compatible shortcut string */
function keyEventToShortcut(e: React.KeyboardEvent): string | null {
  // Ignore modifier-only presses
  if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return null;

  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push("CommandOrControl");
  if (e.shiftKey) parts.push("Shift");
  if (e.altKey) parts.push("Alt");

  // Need at least one modifier
  if (parts.length === 0) return null;

  // Map common key names to Tauri format
  let key = e.key;
  if (key.length === 1) {
    key = key.toUpperCase();
  } else {
    // Map special keys
    const keyMap: Record<string, string> = {
      ArrowUp: "Up",
      ArrowDown: "Down",
      ArrowLeft: "Left",
      ArrowRight: "Right",
      Backspace: "Backspace",
      Delete: "Delete",
      Enter: "Enter",
      Escape: "Escape",
      Tab: "Tab",
      " ": "Space",
    };
    key = keyMap[key] ?? key;
  }

  parts.push(key);
  return parts.join("+");
}

/** Display shortcut in a human-readable form */
function displayShortcut(shortcut: string): string {
  return shortcut.replace("CommandOrControl", "Cmd/Ctrl");
}

export function SettingsDialog() {
  const open = useAppStore((s) => s.isSettingsOpen);
  const setOpen = useAppStore((s) => s.setSettingsOpen);

  const timeblockStartHour = useSettingsStore((s) => s.timeblockStartHour);
  const timeblockEndHour = useSettingsStore((s) => s.timeblockEndHour);
  const inboxShortcut = useSettingsStore((s) => s.inboxShortcut);
  const wmShortcut = useSettingsStore((s) => s.wmShortcut);
  const shutdownRemindTime = useSettingsStore((s) => s.shutdownRemindTime);
  const setTimeblockStartHour = useSettingsStore((s) => s.setTimeblockStartHour);
  const setTimeblockEndHour = useSettingsStore((s) => s.setTimeblockEndHour);
  const setInboxShortcut = useSettingsStore((s) => s.setInboxShortcut);
  const setWmShortcut = useSettingsStore((s) => s.setWmShortcut);
  const setShutdownRemindTime = useSettingsStore((s) => s.setShutdownRemindTime);

  const [recordingInbox, setRecordingInbox] = useState(false);
  const [recordingWm, setRecordingWm] = useState(false);

  const handleInboxKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const shortcut = keyEventToShortcut(e);
      if (shortcut) {
        setInboxShortcut(shortcut);
        setRecordingInbox(false);
      }
    },
    [setInboxShortcut],
  );

  const handleWmKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const shortcut = keyEventToShortcut(e);
      if (shortcut) {
        setWmShortcut(shortcut);
        setRecordingWm(false);
      }
    },
    [setWmShortcut],
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="general">
          <TabsList className="w-full">
            <TabsTrigger value="general" className="flex-1 text-xs">
              General
            </TabsTrigger>
            <TabsTrigger value="data" className="flex-1 text-xs">
              Data
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="mt-4 space-y-5">
            {/* Timeblock hours */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Time Block Range</h4>
              <div className="flex items-center gap-3">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs text-muted-foreground">Start</Label>
                  <Select
                    value={String(timeblockStartHour)}
                    onValueChange={(val) => setTimeblockStartHour(parseInt(val, 10))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HOUR_OPTIONS.filter((h) => parseInt(h.value) < timeblockEndHour).map(
                        (h) => (
                          <SelectItem key={h.value} value={h.value}>
                            {h.label}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <span className="pt-5 text-sm text-muted-foreground">~</span>
                <div className="flex-1 space-y-1">
                  <Label className="text-xs text-muted-foreground">End</Label>
                  <Select
                    value={String(timeblockEndHour)}
                    onValueChange={(val) => setTimeblockEndHour(parseInt(val, 10))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HOUR_OPTIONS.filter((h) => parseInt(h.value) > timeblockStartHour).map(
                        (h) => (
                          <SelectItem key={h.value} value={h.value}>
                            {h.label}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Separator />

            {/* Global shortcuts */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Shortcuts</h4>

              {/* Inbox shortcut */}
              <div className="flex items-center gap-3">
                <Label className="w-32 text-xs text-muted-foreground">Inbox Popup</Label>
                {recordingInbox ? (
                  <Input
                    className="h-8 w-48 text-xs"
                    placeholder="Press shortcut..."
                    onKeyDown={handleInboxKeyDown}
                    onBlur={() => setRecordingInbox(false)}
                    autoFocus
                    readOnly
                  />
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-48 justify-start text-xs font-normal"
                    onClick={() => setRecordingInbox(true)}
                  >
                    {displayShortcut(inboxShortcut)}
                  </Button>
                )}
              </div>

              {/* Working Memory shortcut */}
              <div className="flex items-center gap-3">
                <Label className="w-32 text-xs text-muted-foreground">Working Memory</Label>
                {recordingWm ? (
                  <Input
                    className="h-8 w-48 text-xs"
                    placeholder="Press shortcut..."
                    onKeyDown={handleWmKeyDown}
                    onBlur={() => setRecordingWm(false)}
                    autoFocus
                    readOnly
                  />
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-48 justify-start text-xs font-normal"
                    onClick={() => setRecordingWm(true)}
                  >
                    {displayShortcut(wmShortcut)}
                  </Button>
                )}
              </div>
            </div>

            <Separator />

            {/* Shutdown remind time */}
            <div className="space-y-1">
              <Label className="text-sm font-medium">Shutdown Reminder</Label>
              <p className="text-xs text-muted-foreground">
                Set a time to receive a daily shutdown reminder notification.
              </p>
              <Input
                type="time"
                value={shutdownRemindTime}
                onChange={(e) => setShutdownRemindTime(e.target.value)}
                className="w-40"
                placeholder="HH:MM"
              />
              {shutdownRemindTime && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground"
                  onClick={() => setShutdownRemindTime("")}
                >
                  Clear
                </Button>
              )}
            </div>
          </TabsContent>

          <TabsContent value="data" className="mt-4 space-y-4">
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Export Database</h4>
              <p className="text-xs text-muted-foreground">
                Save a copy of your database to a file.
              </p>
              <Button variant="outline" size="sm" onClick={exportDatabase}>
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>

          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
