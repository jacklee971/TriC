import { useState, useEffect, useMemo } from "react";
import { format, addDays } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAppStore } from "@/stores/appStore";
import { useTaskStore } from "@/stores/taskStore";
import { useWorkingMemoryStore } from "@/stores/workingMemoryStore";
import { shutdownLogQueries, timeBlockQueries } from "@/lib/database";

export function ShutdownDialog() {
  const open = useAppStore((s) => s.isShutdownDialogOpen);
  const setOpen = useAppStore((s) => s.setShutdownDialogOpen);

  const unprocessedCount = useTaskStore((s) => s.getUnprocessedInboxCount());
  const workingMemoryContent = useWorkingMemoryStore((s) => s.content);

  // Check tomorrow's time blocks (recalculate when dialog opens)
  const tomorrow = useMemo(() => format(addDays(new Date(), 1), "yyyy-MM-dd"), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const [tomorrowBlocks, setTomorrowBlocks] = useState<number>(0);

  useEffect(() => {
    if (open) {
      timeBlockQueries.getByDate(tomorrow).then((blocks) => {
        setTomorrowBlocks(blocks.length);
      });
    }
  }, [open, tomorrow]);

  // Auto-compute checklist items based on actual state
  const inboxCleared = unprocessedCount === 0;
  const tomorrowPlanned = tomorrowBlocks > 0;
  const workingMemoryCleared = !workingMemoryContent || workingMemoryContent.trim() === "";

  const [items, setItems] = useState([
    { id: "inbox", label: "Inbox cleared", checked: false, autoStatus: "" },
    { id: "tomorrow", label: "Tomorrow planned", checked: false, autoStatus: "" },
    { id: "memory", label: "Working memory cleared", checked: false, autoStatus: "" },
  ]);

  // Update auto-status when dialog opens
  useEffect(() => {
    if (open) {
      setItems([
        {
          id: "inbox",
          label: `Inbox cleared`,
          checked: inboxCleared,
          autoStatus: inboxCleared ? "Auto-verified" : `${unprocessedCount} items remaining`,
        },
        {
          id: "tomorrow",
          label: `Tomorrow planned`,
          checked: tomorrowPlanned,
          autoStatus: tomorrowPlanned ? `${tomorrowBlocks} blocks scheduled` : "No blocks yet",
        },
        {
          id: "memory",
          label: `Working memory cleared`,
          checked: workingMemoryCleared,
          autoStatus: workingMemoryCleared ? "Empty" : "Has content",
        },
      ]);
    }
  }, [open, inboxCleared, tomorrowPlanned, workingMemoryCleared, unprocessedCount, tomorrowBlocks]);

  const allChecked = items.every((item) => item.checked);

  const handleToggle = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    );
  };

  const clearInbox = useTaskStore((s) => s.clearInbox);
  const refreshInbox = useTaskStore((s) => s.refreshInbox);
  const updateWorkingMemory = useWorkingMemoryStore((s) => s.updateContent);

  const handleComplete = async () => {
    // Save shutdown log to DB
    const today = format(new Date(), "yyyy-MM-dd");
    await shutdownLogQueries.create({
      date: today,
      completedAt: new Date().toISOString(),
      inboxCleared: items.find((i) => i.id === "inbox")?.checked ?? false,
      tomorrowPlanned: items.find((i) => i.id === "tomorrow")?.checked ?? false,
      workingMemoryCleared: items.find((i) => i.id === "memory")?.checked ?? false,
    });

    // Only clear inbox/working memory if the user checked those items
    if (items.find((i) => i.id === "inbox")?.checked) {
      await clearInbox();
      await refreshInbox();
    }
    if (items.find((i) => i.id === "memory")?.checked) {
      updateWorkingMemory("");
    }

    setOpen(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Shutdown Routine</DialogTitle>
          <DialogDescription>
            Review these items before ending your day.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {!allChecked && (
            <Button
              variant="outline"
              size="sm"
              className="w-fit text-xs"
              onClick={() =>
                setItems((prev) => prev.map((item) => ({ ...item, checked: true })))
              }
            >
              Check all
            </Button>
          )}
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => handleToggle(item.id)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span className="text-sm">{item.label}</span>
              </label>
              <Badge variant={item.checked ? "default" : "secondary"} className="text-[10px]">
                {item.autoStatus}
              </Badge>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button disabled={!allChecked} onClick={handleComplete}>
            Shutdown Complete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
