import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableKanbanCard } from "./SortableKanbanCard";
import { cn } from "@/lib/utils";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import { useTaskStore } from "@/stores/taskStore";
import type { Task, QuarterGoal, ColumnStatus } from "@/types";

const COLUMN_LABELS: Record<ColumnStatus, string> = {
  to_be_processed: "To be processed",
  waiting: "Waiting",
  in_progress: "In progress",
  done: "Done",
};

interface KanbanColumnProps {
  columnStatus: ColumnStatus;
  tasks: Task[];
  quarterGoals: QuarterGoal[];
  roleId?: string;
  onCardClick: (task: Task) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function KanbanColumn({
  columnStatus,
  tasks,
  quarterGoals,
  roleId,
  onCardClick,
  collapsed = false,
  onToggleCollapse,
}: KanbanColumnProps) {
  const goalMap = new Map(quarterGoals.map((g) => [g.id, g]));
  const clearDoneTasks = useTaskStore((s) => s.clearDoneTasks);
  const sortedTasks = [...tasks].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0),
  );
  const taskIds = sortedTasks.map((t) => t.id);

  const { isOver, setNodeRef } = useDroppable({
    id: `column-${columnStatus}`,
    data: { type: "kanban-column", columnStatus },
  });

  // Collapsed Done column
  if (collapsed) {
    return (
      <div
        ref={setNodeRef}
        className="flex w-10 shrink-0 cursor-pointer flex-col items-center gap-2 rounded-md p-1 transition-colors hover:bg-accent/50"
        onClick={onToggleCollapse}
      >
        <div className="flex flex-col items-center gap-1">
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
          <Badge variant="secondary" className="h-5 text-[10px]">
            {tasks.length}
          </Badge>
        </div>
        <span className="text-xs font-semibold [writing-mode:vertical-lr]">
          {COLUMN_LABELS[columnStatus]}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      role="region"
      aria-label={`${COLUMN_LABELS[columnStatus]} column, ${tasks.length} tasks`}
      className={cn(
        "flex flex-1 flex-col gap-2 rounded-md p-1 transition-colors",
        isOver && "bg-accent/50",
      )}
    >
      <div className="flex items-center gap-2 px-1">
        <h3 className="text-sm font-semibold">{COLUMN_LABELS[columnStatus]}</h3>
        <Badge variant="secondary" className="h-5 text-[10px]">
          {tasks.length}
        </Badge>
        <div className="ml-auto flex items-center gap-0.5">
          {columnStatus === "done" && roleId && tasks.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-5 w-5">
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => clearDoneTasks(roleId)}
                >
                  Clear all done tasks
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {onToggleCollapse && (
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={onToggleCollapse}
            >
              <ChevronRight className="h-3.5 w-3.5 rotate-180" />
            </Button>
          )}
        </div>
      </div>
      <ScrollArea className="flex-1">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-2 pr-2">
            {sortedTasks.map((task) => (
              <SortableKanbanCard
                key={task.id}
                task={task}
                quarterGoal={
                  task.quarterGoalId
                    ? goalMap.get(task.quarterGoalId)
                    : undefined
                }
                onClick={onCardClick}
              />
            ))}
          </div>
        </SortableContext>
      </ScrollArea>
    </div>
  );
}
