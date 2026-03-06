import { useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type CollisionDetection,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { ask } from "@tauri-apps/plugin-dialog";
import { format } from "date-fns";
import { KanbanCard } from "./KanbanCard";
import { useTaskStore } from "@/stores/taskStore";
import { useTimeBlockStore } from "@/stores/timeBlockStore";
import { useQuarterGoalStore } from "@/stores/quarterGoalStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { timeBlockQueries } from "@/lib/database";
import { calculatePosition } from "@/lib/position";
import type { Task, ColumnStatus } from "@/types";

const WIP_LIMIT = 10;

interface BoardDndProviderProps {
  children: React.ReactNode;
}

export function BoardDndProvider({ children }: BoardDndProviderProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const kanbanTasks = useTaskStore((s) => s.kanbanTasks);
  const updateTaskPosition = useTaskStore((s) => s.updateTaskPosition);
  const getInProgressCount = useTaskStore((s) => s.getInProgressCount);
  const addTimeBlock = useTimeBlockStore((s) => s.addTimeBlock);
  const timeBlocks = useTimeBlockStore((s) => s.timeBlocks);
  const allScheduledTaskIds = useTimeBlockStore((s) => s.allScheduledTaskIds);
  const deleteTimeBlock = useTimeBlockStore((s) => s.deleteTimeBlock);
  const currentDate = useTimeBlockStore((s) => s.currentDate);
  const refreshScheduledTaskIds = useTimeBlockStore((s) => s.refreshScheduledTaskIds);
  const goals = useQuarterGoalStore((s) => s.goals);
  const timeblockEndHour = useSettingsStore((s) => s.timeblockEndHour);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const { active } = event;
      const data = active.data.current;
      if (data?.type === "kanban-card") {
        setActiveTask(data.task as Task);
      }
    },
    [],
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      setActiveTask(null);
      const { active, over } = event;
      if (!over) return;

      const activeData = active.data.current;
      const overData = over.data.current;

      if (!activeData || activeData.type !== "kanban-card") return;
      const taskId = activeData.taskId as string;
      const task = kanbanTasks.find((t) => t.id === taskId);
      if (!task) return;

      // Drop onto a time slot -> create time block
      if (overData?.type === "time-slot") {
        const startTime = overData.startTime as string;
        const durationMin = task.estimatedMin ?? 60;
        const timeParts = startTime.split(":").map(Number);
        const h = timeParts[0] ?? 0;
        const m = timeParts[1] ?? 0;
        const endMinutes = Math.min(h * 60 + m + durationMin, timeblockEndHour * 60);
        const endH = Math.floor(endMinutes / 60);
        const endM = endMinutes % 60;
        const endTime = `${endH.toString().padStart(2, "0")}:${endM.toString().padStart(2, "0")}`;

        const dateStr = format(currentDate, "yyyy-MM-dd");

        // Check for duplicate on current date
        const existingToday = timeBlocks.find(
          (b) => b.taskId === task.id,
        );

        if (existingToday) {
          // Same date: confirm time change
          const oldTime = `${existingToday.startTime}-${existingToday.endTime}`;
          const confirmed = await ask(
            `Already scheduled at ${oldTime}. Move to ${startTime}-${endTime}?`,
            { title: "Change time?", kind: "warning" },
          );
          if (!confirmed) return;
          await deleteTimeBlock(existingToday.id);
          toast.info(`Moved from ${oldTime} to ${startTime}-${endTime}`);
        } else if (allScheduledTaskIds.has(task.id)) {
          // Different date: confirm move to today
          const confirmed = await ask(
            `This task is already scheduled on another day. Move to today (${dateStr})?`,
            { title: "Move schedule?", kind: "warning" },
          );
          if (!confirmed) return;
          // Delete existing blocks on other dates
          const otherBlocks = await timeBlockQueries.getByTaskId(task.id);
          for (const block of otherBlocks) {
            await timeBlockQueries.delete(block.id);
          }
          await refreshScheduledTaskIds();
          toast.info("Removed from other day and moved to today");
        }

        await addTimeBlock({
          taskId: task.id,
          date: dateStr,
          startTime,
          endTime,
          label: task.text,
          roleId: task.roleId ?? undefined,
        });
        return;
      }

      // Drop onto a kanban column -> move card
      if (overData?.type === "kanban-column") {
        const targetColumn = overData.columnStatus as ColumnStatus;

        // WIP limit check for in_progress
        if (
          targetColumn === "in_progress" &&
          task.columnStatus !== "in_progress" &&
          task.roleId
        ) {
          const count = getInProgressCount(task.roleId);
          if (count >= WIP_LIMIT) {
            toast.warning(`"In progress" column is limited to ${WIP_LIMIT} tasks`);
            return;
          }
        }

        // Calculate position (append to end)
        const columnTasks = kanbanTasks
          .filter((t) => t.roleId === task.roleId && t.columnStatus === targetColumn)
          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

        const lastTask = columnTasks[columnTasks.length - 1];
        const lastPos = lastTask ? (lastTask.position ?? 0) : null;
        const position = calculatePosition(lastPos, null);

        await updateTaskPosition(taskId, targetColumn, position);
        return;
      }

      // Drop onto another kanban card -> reorder within column
      if (overData?.type === "kanban-card") {
        const overTaskId = overData.taskId as string;
        const overTask = kanbanTasks.find((t) => t.id === overTaskId);
        if (!overTask || overTask.id === taskId) return;

        const targetColumn = overTask.columnStatus;
        if (!targetColumn) return;

        // WIP limit check
        if (
          targetColumn === "in_progress" &&
          task.columnStatus !== "in_progress" &&
          task.roleId
        ) {
          const count = getInProgressCount(task.roleId);
          if (count >= WIP_LIMIT) {
            toast.warning(`"In progress" column is limited to ${WIP_LIMIT} tasks`);
            return;
          }
        }

        // Find position relative to over task
        const columnTasks = kanbanTasks
          .filter(
            (t) =>
              t.roleId === overTask.roleId &&
              t.columnStatus === targetColumn &&
              t.id !== taskId,
          )
          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

        const overIndex = columnTasks.findIndex((t) => t.id === overTaskId);
        if (overIndex === -1) return;
        const prevTask = overIndex > 0 ? columnTasks[overIndex - 1] : undefined;
        const prev = prevTask ? (prevTask.position ?? 0) : null;
        const overTaskInColumn = columnTasks[overIndex];
        const next = overTaskInColumn ? (overTaskInColumn.position ?? 0) : 0;
        const position = calculatePosition(prev, next);

        await updateTaskPosition(taskId, targetColumn, position);
      }
    },
    [kanbanTasks, updateTaskPosition, getInProgressCount, addTimeBlock, timeBlocks, allScheduledTaskIds, deleteTimeBlock, refreshScheduledTaskIds, currentDate, timeblockEndHour],
  );

  // Use pointerWithin for cross-container detection, fallback to closestCenter
  const collisionDetection: CollisionDetection = useCallback(
    (args) => {
      const pointerCollisions = pointerWithin(args);
      if (pointerCollisions.length > 0) return pointerCollisions;
      return closestCenter(args);
    },
    [],
  );

  const activeGoal = activeTask?.quarterGoalId
    ? goals.find((g) => g.id === activeTask.quarterGoalId)
    : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {children}
      <DragOverlay>
        {activeTask && (
          <div className="w-56 rotate-3 opacity-90">
            <KanbanCard
              task={activeTask}
              quarterGoal={activeGoal}
              onClick={() => {}}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
