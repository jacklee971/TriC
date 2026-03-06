import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Target } from "lucide-react";
import type { QuarterGoal } from "@/types";

interface QuarterlyGoalBannerProps {
  goals: QuarterGoal[];
}

export function QuarterlyGoalBanner({ goals }: QuarterlyGoalBannerProps) {
  // Show goals with progress < 100 (i.e., not yet completed)
  const activeGoals = goals.filter((g) => g.progress < 100);

  if (activeGoals.length === 0) return null;

  return (
    <Card className="flex-row items-center gap-3 bg-muted/30 p-3">
      <Target className="h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Q{activeGoals[0]?.quarter} Goals:
        </span>
        {activeGoals.map((goal) => (
          <Badge key={goal.id} variant="outline" className="text-xs">
            {goal.title}
          </Badge>
        ))}
      </div>
    </Card>
  );
}
