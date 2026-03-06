import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";

interface DroppableTimeSlotProps {
  slotIndex: number;
  startTime: string;
  slotHeight: number;
  children?: React.ReactNode;
}

export function DroppableTimeSlot({
  slotIndex,
  startTime,
  slotHeight,
  children,
}: DroppableTimeSlotProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: `time-slot-${slotIndex}`,
    data: { type: "time-slot", startTime },
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "absolute right-0 left-0 border-t border-border/40",
        isOver && "bg-primary/10",
      )}
      style={{ top: `${slotIndex * slotHeight}px`, height: `${slotHeight}px` }}
    >
      <span className="absolute left-1 top-1 text-[10px] text-muted-foreground">
        {startTime}
      </span>
      {children}
    </div>
  );
}
