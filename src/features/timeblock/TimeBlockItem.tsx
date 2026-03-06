import { useState, useCallback, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CheckCircle, Trash2 } from "lucide-react";
import { useTimeBlockStore } from "@/stores/timeBlockStore";
import { useTaskStore } from "@/stores/taskStore";
import { cn } from "@/lib/utils";
import type { TimeBlock, Role } from "@/types";

const SLOT_HEIGHT = 48; // px per 30min
const SNAP_MINUTES = 15;

function timeToMinutes(time: string): number {
  const parts = time.split(":").map(Number);
  const h = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  return h * 60 + m;
}

function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

interface TimeBlockItemProps {
  block: TimeBlock;
  role?: Role;
  dayStartMinutes: number;
  dayEndMinutes: number;
  column?: number;
  totalColumns?: number;
}

export function TimeBlockItem({
  block,
  role,
  dayStartMinutes,
  dayEndMinutes,
  column = 0,
  totalColumns = 1,
}: TimeBlockItemProps) {
  const updateTimes = useTimeBlockStore((s) => s.updateTimes);
  const deleteTimeBlock = useTimeBlockStore((s) => s.deleteTimeBlock);
  const updateTaskPosition = useTaskStore((s) => s.updateTaskPosition);
  const kanbanTasks = useTaskStore((s) => s.kanbanTasks);
  const [isResizing, setIsResizing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [localStartTime, setLocalStartTime] = useState(block.startTime);
  const [localEndTime, setLocalEndTime] = useState(block.endTime);
  const resizeRef = useRef<{ startY: number; startEndMin: number } | null>(null);
  const dragRef = useRef<{ startY: number; startStartMin: number; duration: number } | null>(null);
  // Track active document listeners for cleanup on unmount
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      // Remove any lingering document listeners when component unmounts during drag/resize
      cleanupRef.current?.();
    };
  }, []);

  // Check if the associated task is done
  const linkedTask = block.taskId ? kanbanTasks.find((t) => t.id === block.taskId) : null;
  const isDone = linkedTask?.columnStatus === "done";

  const startMin = timeToMinutes(isDragging ? localStartTime : block.startTime);
  const endMin = timeToMinutes(isResizing ? localEndTime : isDragging ? localEndTime : block.endTime);
  const durationMin = endMin - startMin;
  const top = ((startMin - dayStartMinutes) / 30) * SLOT_HEIGHT;
  const height = Math.max((durationMin / 30) * SLOT_HEIGHT, SLOT_HEIGHT / 2);
  const borderColor = role?.color ?? "#6B7280";

  // Calculate width/left for overlap layout
  const LEFT_OFFSET = 40; // px, space for time labels
  const widthPercent = totalColumns > 1 ? `calc((100% - ${LEFT_OFFSET}px) / ${totalColumns} - 2px)` : `calc(100% - ${LEFT_OFFSET}px - 4px)`;
  const leftCalc = totalColumns > 1
    ? `calc(${LEFT_OFFSET}px + ${column} * (100% - ${LEFT_OFFSET}px) / ${totalColumns})`
    : `${LEFT_OFFSET}px`;

  // Mark task as done — read store directly at click time to avoid stale closure
  const handleMarkDone = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!block.taskId) return;
      const task = useTaskStore.getState().kanbanTasks.find((t) => t.id === block.taskId);
      if (!task) return;
      await updateTaskPosition(block.taskId, "done", task.position ?? 0);
    },
    [block.taskId, updateTaskPosition],
  );

  // Delete this time block
  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      deleteTimeBlock(block.id);
    },
    [block.id, deleteTimeBlock],
  );

  // Drag to move entire block (top area)
  const handleDragStart = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      const blockStartMin = timeToMinutes(block.startTime);
      const blockEndMin = timeToMinutes(block.endTime);
      setLocalStartTime(block.startTime);
      setLocalEndTime(block.endTime);
      dragRef.current = {
        startY: e.clientY,
        startStartMin: blockStartMin,
        duration: blockEndMin - blockStartMin,
      };

      const handleMove = (ev: PointerEvent) => {
        if (!dragRef.current) return;
        const deltaY = ev.clientY - dragRef.current.startY;
        const deltaMin = (deltaY / SLOT_HEIGHT) * 30;
        const newStartMin = Math.round(
          (dragRef.current.startStartMin + deltaMin) / SNAP_MINUTES,
        ) * SNAP_MINUTES;
        const clampedStart = Math.max(dayStartMinutes, Math.min(newStartMin, dayEndMinutes - dragRef.current.duration));
        const clampedEnd = clampedStart + dragRef.current.duration;
        setLocalStartTime(minutesToTime(clampedStart));
        setLocalEndTime(minutesToTime(clampedEnd));
      };

      const handleUp = () => {
        setIsDragging(false);
        document.removeEventListener("pointermove", handleMove);
        document.removeEventListener("pointerup", handleUp);
        cleanupRef.current = null;
        // Commit to DB
        setLocalStartTime((currentStart) => {
          setLocalEndTime((currentEnd) => {
            updateTimes(block.id, currentStart, currentEnd);
            return currentEnd;
          });
          return currentStart;
        });
      };

      document.addEventListener("pointermove", handleMove);
      document.addEventListener("pointerup", handleUp);
      cleanupRef.current = () => {
        document.removeEventListener("pointermove", handleMove);
        document.removeEventListener("pointerup", handleUp);
      };
    },
    [block.id, block.startTime, block.endTime, dayStartMinutes, dayEndMinutes, updateTimes],
  );

  // Resize from bottom
  const handleResizeStart = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsResizing(true);
      setLocalEndTime(block.endTime);
      resizeRef.current = {
        startY: e.clientY,
        startEndMin: timeToMinutes(block.endTime),
      };

      const handleMove = (ev: PointerEvent) => {
        if (!resizeRef.current) return;
        const deltaY = ev.clientY - resizeRef.current.startY;
        const deltaMin = (deltaY / SLOT_HEIGHT) * 30;
        const blockStartMin = timeToMinutes(block.startTime);
        const newEndMin = Math.max(
          blockStartMin + SNAP_MINUTES,
          Math.round((resizeRef.current.startEndMin + deltaMin) / SNAP_MINUTES) * SNAP_MINUTES,
        );
        const clamped = Math.min(newEndMin, dayEndMinutes);
        setLocalEndTime(minutesToTime(clamped));
      };

      const handleUp = () => {
        setIsResizing(false);
        document.removeEventListener("pointermove", handleMove);
        document.removeEventListener("pointerup", handleUp);
        cleanupRef.current = null;
        // Commit to DB
        setLocalEndTime((current) => {
          updateTimes(block.id, block.startTime, current);
          return current;
        });
      };

      document.addEventListener("pointermove", handleMove);
      document.addEventListener("pointerup", handleUp);
      cleanupRef.current = () => {
        document.removeEventListener("pointermove", handleMove);
        document.removeEventListener("pointerup", handleUp);
      };
    },
    [block.id, block.startTime, block.endTime, dayEndMinutes, updateTimes],
  );

  const displayStartTime = isDragging ? localStartTime : block.startTime;
  const displayEndTime = isResizing ? localEndTime : isDragging ? localEndTime : block.endTime;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Card
          className={cn(
            "absolute gap-0 overflow-hidden border-l-4 p-2",
            isDone && "opacity-50",
          )}
          style={{
            top: `${top}px`,
            height: `${height}px`,
            left: leftCalc,
            width: widthPercent,
            borderLeftColor: borderColor,
          }}
        >
          {/* Drag handle: entire card body (except resize handle and done button) */}
          <div
            className="absolute top-0 right-0 bottom-2 left-0 cursor-grab active:cursor-grabbing"
            onPointerDown={handleDragStart}
          />

          <div className="relative flex items-start justify-between">
            <p className={cn("truncate text-xs font-medium", isDone && "line-through")}>
              {block.label ?? "Block"}
            </p>
            <div className="relative z-10 flex items-center gap-0.5">
              {block.taskId && !isDone && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5 shrink-0"
                  onClick={handleMarkDone}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <CheckCircle className="h-3.5 w-3.5 text-muted-foreground hover:text-green-500" />
                </Button>
              )}
              {isDone && (
                <CheckCircle className="h-3.5 w-3.5 shrink-0 text-green-500" />
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 shrink-0"
                onClick={handleDelete}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
              </Button>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {displayStartTime} - {displayEndTime}
          </p>

          {/* Resize handle */}
          <div
            className="absolute right-0 bottom-0 left-0 h-2 cursor-ns-resize hover:bg-foreground/10"
            onPointerDown={handleResizeStart}
          />
        </Card>
      </TooltipTrigger>
      <TooltipContent>
        <p>
          {block.label ?? "Block"} ({block.startTime} - {block.endTime})
        </p>
        {role && <p className="text-xs text-muted-foreground">{role.name}</p>}
      </TooltipContent>
    </Tooltip>
  );
}
