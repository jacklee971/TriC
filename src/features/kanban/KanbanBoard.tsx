import { useState } from "react";
import { KanbanColumn } from "./KanbanColumn";
import type { Task, QuarterGoal, ColumnStatus } from "@/types";

const COLUMNS: ColumnStatus[] = [
  "to_be_processed",
  "waiting",
  "in_progress",
  "done",
];

interface KanbanBoardProps {
  tasks: Task[];
  quarterGoals: QuarterGoal[];
  roleId?: string;
  onCardClick: (task: Task) => void;
}

export function KanbanBoard({
  tasks,
  quarterGoals,
  roleId,
  onCardClick,
}: KanbanBoardProps) {
  const [isDoneCollapsed, setIsDoneCollapsed] = useState(false);

  const tasksByColumn = COLUMNS.reduce(
    (acc, col) => {
      acc[col] = tasks.filter((t) => t.columnStatus === col);
      return acc;
    },
    {} as Record<ColumnStatus, Task[]>,
  );

  return (
    <div className="flex flex-1 gap-4 overflow-hidden">
      {COLUMNS.map((col) => (
        <KanbanColumn
          key={col}
          columnStatus={col}
          tasks={tasksByColumn[col]}
          quarterGoals={quarterGoals}
          roleId={roleId}
          onCardClick={onCardClick}
          collapsed={col === "done" && isDoneCollapsed}
          onToggleCollapse={col === "done" ? () => setIsDoneCollapsed((v) => !v) : undefined}
        />
      ))}
    </div>
  );
}
