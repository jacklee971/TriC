import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface DateNavigatorProps {
  date: Date;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

export function DateNavigator({
  date,
  onPrev,
  onNext,
  onToday,
}: DateNavigatorProps) {
  const isToday =
    format(date, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onPrev}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <button
        onClick={onToday}
        className="rounded px-2 py-1 text-sm font-medium hover:bg-muted"
      >
        {format(date, "MMM d (EEE)")}
      </button>
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onNext}>
        <ChevronRight className="h-4 w-4" />
      </Button>
      {!isToday && (
        <Button
          variant="outline"
          size="sm"
          className="ml-1 h-6 text-xs"
          onClick={onToday}
        >
          Today
        </Button>
      )}
    </div>
  );
}
