import { formatDistanceToNow } from "date-fns";
import { Trash2, FileText } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Task } from "@/types";

interface InboxItemProps {
  task: Task;
  selected?: boolean;
  onSelect?: (id: string, shiftKey: boolean) => void;
  onDelete: (id: string) => void;
  onOpenNotes?: (task: Task) => void;
}

export function InboxItem({
  task,
  selected = false,
  onSelect,
  onDelete,
  onOpenNotes,
}: InboxItemProps) {
  const isCompleted = task.completedAt !== null;
  const isMoved = task.movedToBoard;

  return (
    <div
      className={cn(
        "group/item flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/50",
        selected && "bg-accent/60",
      )}
      onClick={(e) => onSelect?.(task.id, e.shiftKey)}
    >
      <Checkbox
        checked={selected}
        onCheckedChange={() => onSelect?.(task.id, false)}
        onClick={(e) => e.stopPropagation()}
        aria-label={`${task.text} select`}
      />
      <span
        className={cn(
          "flex-1 text-sm",
          (isCompleted || isMoved) && "text-muted-foreground line-through",
        )}
      >
        {task.text}
      </span>
      <span className="shrink-0 text-xs text-muted-foreground">
        {formatDistanceToNow(new Date(task.createdAt), {
          addSuffix: true,
        })}
      </span>
      {onOpenNotes && (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-100"
          onClick={(e) => {
            e.stopPropagation();
            onOpenNotes(task);
          }}
          aria-label={`${task.text} notes`}
        >
          <FileText className="h-4 w-4 text-muted-foreground" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-100"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(task.id);
        }}
        aria-label={`${task.text} delete`}
      >
        <Trash2 className="h-4 w-4 text-muted-foreground" />
      </Button>
    </div>
  );
}
