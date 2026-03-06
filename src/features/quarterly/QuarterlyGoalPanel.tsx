import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useQuarterGoalStore } from "@/stores/quarterGoalStore";
import { cn } from "@/lib/utils";
import type { QuarterGoal } from "@/types";

const QUARTER_LABELS = ["Q1", "Q2", "Q3", "Q4"];

/** Calculate what percentage of the current quarter has elapsed */
function getQuarterProgress(year: number, quarter: number): number {
  const now = new Date();
  const startMonth = (quarter - 1) * 3; // 0-indexed month
  const start = new Date(year, startMonth, 1);
  const end = new Date(year, startMonth + 3, 1); // first day of next quarter
  if (now < start) return 0;
  if (now >= end) return 100;
  const total = end.getTime() - start.getTime();
  const elapsed = now.getTime() - start.getTime();
  return Math.round((elapsed / total) * 100);
}

export function QuarterlyGoalPanel() {
  const goals = useQuarterGoalStore((s) => s.goals);
  const selectedYear = useQuarterGoalStore((s) => s.selectedYear);
  const loadYear = useQuarterGoalStore((s) => s.loadYear);
  const addGoal = useQuarterGoalStore((s) => s.addGoal);
  const updateGoal = useQuarterGoalStore((s) => s.updateGoal);
  const deleteGoal = useQuarterGoalStore((s) => s.deleteGoal);

  const [newGoalText, setNewGoalText] = useState<Record<number, string>>({});

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentQuarter = Math.ceil((now.getMonth() + 1) / 3);

  const goalsByQuarter = (quarter: number) =>
    goals.filter((g) => g.quarter === quarter);

  const handleAddGoal = async (quarter: number) => {
    const text = newGoalText[quarter]?.trim();
    if (!text) return;
    await addGoal({ year: selectedYear, quarter, title: text });
    setNewGoalText((prev) => ({ ...prev, [quarter]: "" }));
  };

  const handleProgressChange = async (goal: QuarterGoal, progress: number) => {
    await updateGoal(goal.id, { progress });
  };

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-hidden">
      {/* Year navigation */}
      <div className="flex items-center justify-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => loadYear(selectedYear - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-lg font-semibold">{selectedYear}</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => loadYear(selectedYear + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* 4-quarter grid */}
      <ScrollArea className="min-h-0 flex-1">
        <div className="grid grid-cols-1 gap-4 pr-3">
          {[1, 2, 3, 4].map((quarter) => {
            const quarterGoals = goalsByQuarter(quarter);
            const isCurrent = selectedYear === currentYear && quarter === currentQuarter;
            const isPast = selectedYear < currentYear ||
              (selectedYear === currentYear && quarter < currentQuarter);
            const progress = isCurrent ? getQuarterProgress(selectedYear, quarter) : undefined;
            return (
              <div
                key={quarter}
                className={cn(
                  "flex flex-col gap-2 rounded-lg p-2",
                  isCurrent && "bg-accent/50 ring-1 ring-primary/20",
                  isPast && "opacity-60",
                )}
              >
                <div className="flex items-center gap-2">
                  <h3 className={cn(
                    "text-sm font-semibold",
                    isCurrent ? "text-primary" : "text-muted-foreground",
                  )}>
                    {QUARTER_LABELS[quarter - 1]}
                  </h3>
                  {isCurrent && (
                    <Badge variant="default" className="h-5 text-[10px]">
                      Current
                    </Badge>
                  )}
                </div>
                {isCurrent && progress !== undefined && (
                  <div className="flex items-center gap-2">
                    <Progress value={progress} className="h-1.5 flex-1" />
                    <span className="text-[10px] text-muted-foreground">{progress}%</span>
                  </div>
                )}

                {quarterGoals.map((goal) => (
                  <QuarterGoalCard
                    key={goal.id}
                    goal={goal}
                    onProgressChange={handleProgressChange}
                    onDelete={deleteGoal}
                    onTitleChange={(title) => updateGoal(goal.id, { title })}
                  />
                ))}

                {/* Add goal input */}
                {quarterGoals.length < 5 && (
                  <div className="flex items-center gap-1">
                    <Input
                      placeholder="Add goal..."
                      className="h-7 text-xs"
                      value={newGoalText[quarter] ?? ""}
                      onChange={(e) =>
                        setNewGoalText((prev) => ({ ...prev, [quarter]: e.target.value }))
                      }
                      onKeyDown={(e) => e.key === "Enter" && handleAddGoal(quarter)}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0"
                      onClick={() => handleAddGoal(quarter)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
                {quarterGoals.length >= 5 && (
                  <p className="text-xs text-muted-foreground">
                    3~5 goals recommended per quarter
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

// --- Quarter Goal Card ---

interface QuarterGoalCardProps {
  goal: QuarterGoal;
  onProgressChange: (goal: QuarterGoal, progress: number) => void;
  onDelete: (id: string) => void;
  onTitleChange: (title: string) => void;
}

function QuarterGoalCard({ goal, onProgressChange, onDelete, onTitleChange }: QuarterGoalCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(goal.title);

  const handleSave = () => {
    if (editTitle.trim() && editTitle !== goal.title) {
      onTitleChange(editTitle.trim());
    }
    setIsEditing(false);
  };

  return (
    <Card className="group gap-1.5 p-3">
      <div className="flex items-start justify-between gap-2">
        {isEditing ? (
          <Input
            className="h-6 text-xs"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleSave}
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
            autoFocus
          />
        ) : (
          <span
            className="flex-1 cursor-pointer text-sm font-medium leading-snug"
            onDoubleClick={() => {
              setEditTitle(goal.title);
              setIsEditing(true);
            }}
          >
            {goal.title}
          </span>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
          onClick={() => onDelete(goal.id)}
        >
          <Trash2 className="h-3 w-3 text-muted-foreground" />
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Slider
          value={[goal.progress]}
          onValueChange={([val]) => onProgressChange(goal, val ?? 0)}
          max={100}
          step={5}
          className="flex-1"
        />
        <span className="w-8 text-right text-xs text-muted-foreground">
          {goal.progress}%
        </span>
      </div>
      <Progress value={goal.progress} className="h-1" />
    </Card>
  );
}
