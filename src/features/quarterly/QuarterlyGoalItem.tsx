import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { QuarterGoal } from "@/types";

interface QuarterlyGoalItemProps {
  goal: QuarterGoal;
}

export function QuarterlyGoalItem({ goal }: QuarterlyGoalItemProps) {
  return (
    <Card className="gap-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold leading-snug">{goal.title}</h3>
        <span className="shrink-0 text-xs text-muted-foreground">
          {goal.progress}%
        </span>
      </div>
      <Progress value={goal.progress} className="h-1.5" />
      {goal.description && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {goal.description}
        </p>
      )}
    </Card>
  );
}
