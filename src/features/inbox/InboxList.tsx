import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { InboxItem } from "./InboxItem";
import { InboxActionBar } from "./InboxActionBar";
import { TaskNoteDialog } from "./TaskNoteDialog";
import { Eye, EyeOff } from "lucide-react";
import { useTaskStore } from "@/stores/taskStore";
import { useRoleStore } from "@/stores/roleStore";
import { calculatePosition } from "@/lib/position";
import type { Task } from "@/types";

interface InboxListProps {
  tasks: Task[];
  onDelete: (id: string) => void;
}

export function InboxList({ tasks, onDelete }: InboxListProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hideMovedItems, setHideMovedItems] = useState(false);
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
  const [noteTask, setNoteTask] = useState<Task | null>(null);

  const roles = useRoleStore((s) => s.roles);
  const moveToKanban = useTaskStore((s) => s.moveToKanban);

  // Filter out moved items if toggle is on
  const visibleTasks = hideMovedItems
    ? tasks.filter((t) => !t.movedToBoard)
    : tasks;

  const handleSelect = useCallback(
    (id: string, shiftKey: boolean) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);

        if (shiftKey && lastSelectedId) {
          // Shift+Click range selection
          const startIdx = visibleTasks.findIndex((t) => t.id === lastSelectedId);
          const endIdx = visibleTasks.findIndex((t) => t.id === id);
          if (startIdx !== -1 && endIdx !== -1) {
            const [from, to] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
            for (let i = from; i <= to; i++) {
              const t = visibleTasks[i];
              if (t) next.add(t.id);
            }
          }
        } else {
          // Toggle single selection
          if (next.has(id)) {
            next.delete(id);
          } else {
            next.add(id);
          }
        }

        return next;
      });
      setLastSelectedId(id);
    },
    [lastSelectedId, visibleTasks],
  );

  const refreshKanban = useTaskStore((s) => s.refreshKanban);

  const handleAssignRole = async (roleId: string) => {
    const selected = tasks.filter((t) => selectedIds.has(t.id) && !t.movedToBoard);
    let lastPosition: number | null = null;
    for (const task of selected) {
      const position = calculatePosition(lastPosition, null);
      lastPosition = position;
      await moveToKanban({
        taskId: task.id,
        roleId,
        columnStatus: "to_be_processed",
        position,
      });
    }
    setSelectedIds(new Set());
    // Sync kanban state with DB to avoid stale duplicates
    await refreshKanban();
  };

  const movedCount = tasks.filter((t) => t.movedToBoard).length;

  if (tasks.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-muted-foreground">Inbox is empty</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      {/* Action bar for selected items */}
      <InboxActionBar
        selectedCount={selectedIds.size}
        roles={roles}
        onAssignRole={handleAssignRole}
        onClearSelection={() => setSelectedIds(new Set())}
      />

      {/* Hide moved items toggle */}
      {movedCount > 0 && (
        <div className="flex items-center justify-end">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => setHideMovedItems((v) => !v)}
          >
            {hideMovedItems ? (
              <>
                <Eye className="h-3.5 w-3.5" />
                Show moved ({movedCount})
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Hide moved ({movedCount})
              </>
            )}
          </Button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="flex flex-col gap-0.5 pr-2">
          {visibleTasks.map((task) => (
            <InboxItem
              key={task.id}
              task={task}
              selected={selectedIds.has(task.id)}
              onSelect={handleSelect}
              onDelete={onDelete}
              onOpenNotes={setNoteTask}
            />
          ))}
        </div>
      </div>

      <TaskNoteDialog
        task={noteTask}
        open={noteTask !== null}
        onOpenChange={(open) => { if (!open) setNoteTask(null); }}
      />
    </div>
  );
}
