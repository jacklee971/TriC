import { useState, useEffect } from "react";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoleTabBar } from "@/features/kanban/RoleTabBar";
import { BoardDndProvider } from "@/features/kanban/BoardDndProvider";
import { KanbanBoard } from "@/features/kanban/KanbanBoard";
import { KanbanCardDetail } from "@/features/kanban/KanbanCardDetail";
import { TimeBlockPanel } from "@/features/timeblock/TimeBlockPanel";
import { QuarterlyGoalPanel } from "@/features/quarterly/QuarterlyGoalPanel";
import { WeeklyPlanView } from "@/features/weekly/WeeklyPlanView";
import { useRoleStore } from "@/stores/roleStore";
import { useTaskStore } from "@/stores/taskStore";
import { useTimeBlockStore } from "@/stores/timeBlockStore";
import { useQuarterGoalStore } from "@/stores/quarterGoalStore";
// Types imported via stores

type RightPanelTab = "daily" | "weekly" | "quarterly";

export function BoardPage() {
  const roles = useRoleStore((s) => s.roles);
  const kanbanTasks = useTaskStore((s) => s.kanbanTasks);
  const timeBlocks = useTimeBlockStore((s) => s.timeBlocks);
  const currentDate = useTimeBlockStore((s) => s.currentDate);
  const setDate = useTimeBlockStore((s) => s.setDate);
  const goals = useQuarterGoalStore((s) => s.goals);

  const [activeRoleId, setActiveRoleId] = useState<string>(() =>
    roles.length > 0 ? (roles[0]?.id ?? "") : "",
  );

  // Update activeRoleId when roles load asynchronously
  useEffect(() => {
    const first = roles[0];
    if (!activeRoleId && first) {
      setActiveRoleId(first.id);
    }
  }, [roles, activeRoleId]);

  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>("daily");
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Filter tasks for the active kanban role
  const filteredTasks = kanbanTasks.filter((t) => t.roleId === activeRoleId);

  // Derive selectedCard from store to stay in sync with edits
  const selectedCard = selectedCardId
    ? kanbanTasks.find((t) => t.id === selectedCardId) ?? null
    : null;

  // Find quarter goal for selected card
  const selectedCardGoal = selectedCard?.quarterGoalId
    ? goals.find((g) => g.id === selectedCard.quarterGoalId)
    : undefined;

  return (
    <BoardDndProvider>
      <div className="flex h-full flex-col">
        {/* Top: Daily | Weekly | Quarterly tabs */}
        <div className="flex items-center justify-between border-b px-4 py-2">
          <Tabs
            value={rightPanelTab}
            onValueChange={(val) => setRightPanelTab(val as RightPanelTab)}
          >
            <TabsList className="h-8">
              <TabsTrigger value="daily" className="text-xs">
                Daily
              </TabsTrigger>
              <TabsTrigger value="weekly" className="text-xs">
                Weekly
              </TabsTrigger>
              <TabsTrigger value="quarterly" className="text-xs">
                Quarterly
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Main content area */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left: Always visible kanban board */}
          <div className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
            <RoleTabBar
              roles={roles}
              activeRoleId={activeRoleId}
              onRoleChange={setActiveRoleId}
            />
            <KanbanBoard
              tasks={filteredTasks}
              quarterGoals={goals}
              roleId={activeRoleId}
              onCardClick={(task) => setSelectedCardId(task.id)}
            />
          </div>

          <Separator orientation="vertical" />

          {/* Right: Panel content switches based on top tab */}
          <div className="flex h-full w-80 flex-col overflow-hidden p-4">
            {rightPanelTab === "daily" && (
              <TimeBlockPanel
                date={currentDate}
                timeBlocks={timeBlocks}
                roles={roles}
                onDateChange={setDate}
              />
            )}
            {rightPanelTab === "weekly" && <WeeklyPlanView />}
            {rightPanelTab === "quarterly" && (
              <QuarterlyGoalPanel />
            )}
          </div>
        </div>

        {/* Card Detail Dialog */}
        <KanbanCardDetail
          task={selectedCard}
          quarterGoal={selectedCardGoal}
          open={selectedCardId !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedCardId(null);
          }}
        />
      </div>
    </BoardDndProvider>
  );
}
