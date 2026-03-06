import { DateNavigator } from "./DateNavigator";
import { TimeBlockTimeline } from "./TimeBlockTimeline";
import type { TimeBlock, Role } from "@/types";

interface TimeBlockPanelProps {
  date: Date;
  timeBlocks: TimeBlock[];
  roles: Role[];
  onDateChange: (date: Date) => void;
}

export function TimeBlockPanel({
  date,
  timeBlocks,
  roles,
  onDateChange,
}: TimeBlockPanelProps) {
  const handlePrev = () => {
    const prev = new Date(date);
    prev.setDate(prev.getDate() - 1);
    onDateChange(prev);
  };

  const handleNext = () => {
    const next = new Date(date);
    next.setDate(next.getDate() + 1);
    onDateChange(next);
  };

  const handleToday = () => {
    onDateChange(new Date());
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <DateNavigator
        date={date}
        onPrev={handlePrev}
        onNext={handleNext}
        onToday={handleToday}
      />
      <TimeBlockTimeline timeBlocks={timeBlocks} roles={roles} />
    </div>
  );
}
