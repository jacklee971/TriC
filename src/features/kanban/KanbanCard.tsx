import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Clock, Timer, CalendarCheck, AtSign } from "lucide-react";
import { useTimeBlockStore } from "@/stores/timeBlockStore";
import { useWeeklyPlanStore } from "@/stores/weeklyPlanStore";
import { format, parseISO } from "date-fns";
import type { Task, QuarterGoal } from "@/types";

interface KanbanCardProps {
  task: Task;
  quarterGoal?: QuarterGoal;
  onClick: (task: Task) => void;
}

export function KanbanCard({ task, quarterGoal, onClick }: KanbanCardProps) {
  const timeBlocks = useTimeBlockStore((s) => s.timeBlocks);
  const allScheduledTaskIds = useTimeBlockStore((s) => s.allScheduledTaskIds);
  const mentionMap = useWeeklyPlanStore((s) => s.mentionMap);
  const scheduledToday = timeBlocks.find((b) => b.taskId === task.id);
  const scheduledAnywhere = allScheduledTaskIds.has(task.id);
  const mentionWeeks = mentionMap.get(task.id);

  return (
    <Card
      className="cursor-pointer gap-0 p-3 transition-shadow hover:shadow-md"
      onClick={() => onClick(task)}
    >
      <p className="text-sm font-medium leading-snug">{task.text}</p>
      <div className="mt-2 flex items-center gap-2">
        {task.estimatedMin != null && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {task.estimatedMin}m
              </span>
            </TooltipTrigger>
            <TooltipContent>Estimated: {task.estimatedMin}min</TooltipContent>
          </Tooltip>
        )}
        {scheduledToday ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="flex items-center gap-1 text-xs text-blue-500">
                <Timer className="h-3 w-3" />
                {scheduledToday.startTime}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              Scheduled: {scheduledToday.startTime}-{scheduledToday.endTime}
            </TooltipContent>
          </Tooltip>
        ) : scheduledAnywhere ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="flex items-center gap-1 text-xs text-blue-400/60">
                <CalendarCheck className="h-3 w-3" />
              </span>
            </TooltipTrigger>
            <TooltipContent>Scheduled on another day</TooltipContent>
          </Tooltip>
        ) : null}
        {mentionWeeks && mentionWeeks.length > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="flex items-center gap-1 text-xs text-violet-500">
                <AtSign className="h-3 w-3" />
              </span>
            </TooltipTrigger>
            <TooltipContent>
              Weekly: {mentionWeeks.map((w) => format(parseISO(w), "M/d")).join(", ")}
            </TooltipContent>
          </Tooltip>
        )}
        {quarterGoal && (
          <Badge variant="outline" className="text-[10px]">
            {quarterGoal.title}
          </Badge>
        )}
      </div>
    </Card>
  );
}
