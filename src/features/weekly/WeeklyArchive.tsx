import { format, parseISO } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import type { WeeklyPlan } from "@/types";

interface WeeklyArchiveProps {
  plans: WeeklyPlan[];
  currentPlanId: string;
  onSelect: (plan: WeeklyPlan) => void;
}

export function WeeklyArchive({
  plans,
  currentPlanId,
  onSelect,
}: WeeklyArchiveProps) {
  // Show past plans (exclude current)
  const pastPlans = plans.filter((p) => p.id !== currentPlanId);

  if (pastPlans.length === 0) {
    return (
      <p className="py-2 text-xs text-muted-foreground">
        No previous week archives
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-xs font-semibold text-muted-foreground">
        Previous Weeks
      </h3>
      <ScrollArea className="max-h-32">
        <div className="flex flex-col gap-0.5">
          {pastPlans.map((plan) => (
            <Button
              key={plan.id}
              variant="ghost"
              size="sm"
              className="h-8 justify-between text-xs"
              onClick={() => onSelect(plan)}
            >
              <span>
                Week of {format(parseISO(plan.weekStart), "MMM d")}
              </span>
              <ChevronRight className="h-3 w-3" />
            </Button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
