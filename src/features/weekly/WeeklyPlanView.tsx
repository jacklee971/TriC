import { useEffect, useCallback, useRef, useMemo } from "react";
import type { JSONContent } from "@tiptap/react";
import { format, parseISO } from "date-fns";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft } from "lucide-react";
import { QuarterlyGoalBanner } from "./QuarterlyGoalBanner";
import { WeeklyEditor } from "./WeeklyEditor";
import { WeeklyArchive } from "./WeeklyArchive";
import { useWeeklyPlanStore } from "@/stores/weeklyPlanStore";
import { useQuarterGoalStore } from "@/stores/quarterGoalStore";
import { extractMentionTaskIds } from "@/lib/mentionUtils";
import { taskMentionQueries } from "@/lib/database";

export function WeeklyPlanView() {
  const currentPlan = useWeeklyPlanStore((s) => s.currentPlan);
  const nextWeekPlan = useWeeklyPlanStore((s) => s.nextWeekPlan);
  const viewingArchive = useWeeklyPlanStore((s) => s.viewingArchive);
  const allPlans = useWeeklyPlanStore((s) => s.allPlans);
  const activeTab = useWeeklyPlanStore((s) => s.activeTab);
  const isLoaded = useWeeklyPlanStore((s) => s.isLoaded);
  const setActiveTab = useWeeklyPlanStore((s) => s.setActiveTab);
  const updateContent = useWeeklyPlanStore((s) => s.updateContent);
  const loadPlan = useWeeklyPlanStore((s) => s.loadPlan);
  const clearArchive = useWeeklyPlanStore((s) => s.clearArchive);
  const ensureCurrentWeekPlan = useWeeklyPlanStore((s) => s.ensureCurrentWeekPlan);
  const ensureNextWeekPlan = useWeeklyPlanStore((s) => s.ensureNextWeekPlan);
  const allGoals = useQuarterGoalStore((s) => s.goals);
  const goals = useMemo(() => {
    const quarter = Math.ceil((new Date().getMonth() + 1) / 3);
    return allGoals.filter((g) => g.quarter === quarter);
  }, [allGoals]);

  const mentionSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup mention sync timer on unmount
  useEffect(() => {
    return () => {
      if (mentionSyncTimer.current) clearTimeout(mentionSyncTimer.current);
    };
  }, []);

  // Wait for store to be loaded before ensuring plans exist
  useEffect(() => {
    if (!isLoaded) return;
    let cancelled = false;
    async function ensurePlans() {
      try {
        await ensureCurrentWeekPlan();
        if (!cancelled) await ensureNextWeekPlan();
      } catch (err) {
        console.error("[WeeklyPlanView] Failed to ensure plans:", err);
      }
    }
    ensurePlans();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded]);

  // When viewing an archive, show that; otherwise show tab-selected plan
  const activePlan = viewingArchive ?? (activeTab === "this" ? currentPlan : nextWeekPlan);

  const handleContentChange = useCallback(
    (html: string) => {
      if (activePlan) {
        updateContent(activePlan.id, html);
      }
    },
    [activePlan, updateContent],
  );

  const handleJsonChange = useCallback(
    (json: JSONContent) => {
      if (!activePlan) return;

      // Debounced mention sync (1000ms)
      if (mentionSyncTimer.current) clearTimeout(mentionSyncTimer.current);
      mentionSyncTimer.current = setTimeout(async () => {
        const taskIds = extractMentionTaskIds(json);
        await taskMentionQueries.syncMentions(activePlan.id, taskIds);
        await useWeeklyPlanStore.getState().refreshMentionMap();
      }, 1000);
    },
    [activePlan],
  );

  if (!currentPlan) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-hidden">
      {/* This Week / Next Week tabs */}
      <Tabs
        value={viewingArchive ? undefined : activeTab}
        onValueChange={(val) => setActiveTab(val as "this" | "next")}
      >
        <TabsList className="h-8">
          <TabsTrigger value="this" className="text-xs">
            This Week
          </TabsTrigger>
          <TabsTrigger value="next" className="text-xs">
            Next Week
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Archive viewing banner */}
      {viewingArchive && (
        <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-1.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={clearArchive}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground">
            Viewing: Week of {format(parseISO(viewingArchive.weekStart), "MMM d, yyyy")}
          </span>
        </div>
      )}

      {!viewingArchive && <QuarterlyGoalBanner goals={goals} />}

      {activePlan ? (
        <WeeklyEditor
          key={activePlan.id}
          content={activePlan.content}
          onChange={handleContentChange}
          onJsonChange={handleJsonChange}
        />
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-muted-foreground">Loading plan...</p>
        </div>
      )}

      <Separator />
      <WeeklyArchive
        plans={allPlans}
        currentPlanId={currentPlan.id}
        onSelect={(plan) => loadPlan(plan.weekStart)}
      />
    </div>
  );
}
