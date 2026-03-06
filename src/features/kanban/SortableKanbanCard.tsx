import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { KanbanCard } from "./KanbanCard";
import type { Task, QuarterGoal } from "@/types";

interface SortableKanbanCardProps {
  task: Task;
  quarterGoal?: QuarterGoal;
  onClick: (task: Task) => void;
}

export function SortableKanbanCard({
  task,
  quarterGoal,
  onClick,
}: SortableKanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: "kanban-card", taskId: task.id, task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <KanbanCard task={task} quarterGoal={quarterGoal} onClick={onClick} />
    </div>
  );
}
