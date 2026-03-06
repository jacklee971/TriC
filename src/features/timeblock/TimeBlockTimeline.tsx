import { ScrollArea } from "@/components/ui/scroll-area";
import { DroppableTimeSlot } from "./DroppableTimeSlot";
import { TimeBlockItem } from "./TimeBlockItem";
import { calculateTimeBlockLayout } from "@/lib/timeBlockLayout";
import { useSettingsStore } from "@/stores/settingsStore";
import type { TimeBlock, Role } from "@/types";

const SLOT_HEIGHT = 48; // px per 30min

interface TimeBlockTimelineProps {
  timeBlocks: TimeBlock[];
  roles: Role[];
}

export function TimeBlockTimeline({
  timeBlocks,
  roles,
}: TimeBlockTimelineProps) {
  const dayStartHour = useSettingsStore((s) => s.timeblockStartHour);
  const dayEndHour = useSettingsStore((s) => s.timeblockEndHour);
  const totalSlots = (dayEndHour - dayStartHour) * 2;
  const dayStartMinutes = dayStartHour * 60;
  const dayEndMinutes = dayEndHour * 60;

  function formatSlotTime(slotIndex: number): string {
    const totalMinutes = dayStartMinutes + slotIndex * 30;
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
  }

  const roleMap = new Map(roles.map((r) => [r.id, r]));
  const layoutedBlocks = calculateTimeBlockLayout(timeBlocks);

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div
        className="relative"
        style={{ height: `${totalSlots * SLOT_HEIGHT}px` }}
      >
        {/* Droppable time slots */}
        {Array.from({ length: totalSlots }, (_, i) => (
          <DroppableTimeSlot
            key={i}
            slotIndex={i}
            startTime={formatSlotTime(i)}
            slotHeight={SLOT_HEIGHT}
          />
        ))}

        {/* Time blocks with overlap layout */}
        {layoutedBlocks.map((block) => (
          <TimeBlockItem
            key={block.id}
            block={block}
            role={block.roleId ? roleMap.get(block.roleId) : undefined}
            dayStartMinutes={dayStartMinutes}
            dayEndMinutes={dayEndMinutes}
            column={block.column}
            totalColumns={block.totalColumns}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
