import {
  startOfWeek,
  subWeeks,
  format,
  subHours,
  subDays,
  subMinutes,
} from "date-fns";
import type {
  Role,
  Task,
  TimeBlock,
  QuarterGoal,
  WorkingMemory,
  WeeklyPlan,
  ColumnStatus,
} from "@/types";

// --- Roles ---
export const dummyRoles: Role[] = [
  { id: "role-1", name: "\uC5C5\uBB34", color: "#3B82F6", position: 0 },
  { id: "role-2", name: "\uC0AC\uC774\uB4DC \uD504\uB85C\uC81D\uD2B8", color: "#22C55E", position: 1 },
  { id: "role-3", name: "\uC0DD\uD65C", color: "#F97316", position: 2 },
];

// --- Helpers ---
const now = new Date();
const todayStr = format(now, "yyyy-MM-dd");
const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 });
const lastWeekStart = subWeeks(thisWeekStart, 1);

function makeTask(
  overrides: Partial<Task> & { id: string; text: string },
): Task {
  return {
    createdAt: subHours(now, 2).toISOString(),
    updatedAt: null,
    completedAt: null,
    roleId: null,
    columnStatus: null,
    position: null,
    estimatedMin: null,
    quarterGoalId: null,
    isDeleted: false,
    movedToBoard: false,
    notes: null,
    ...overrides,
  };
}

// --- Inbox Tasks (roleId: null, columnStatus: null) ---
export const dummyInboxTasks: Task[] = [
  makeTask({
    id: "inbox-1",
    text: "\uD300 \uD68C\uC758 \uC548\uAC74 \uC815\uB9AC\uD558\uAE30",
    createdAt: subMinutes(now, 10).toISOString(),
  }),
  makeTask({
    id: "inbox-2",
    text: "\uB514\uC790\uC778 \uC2DC\uC2A4\uD15C \uB808\uD37C\uB7F0\uC2A4 \uC870\uC0AC",
    createdAt: subMinutes(now, 45).toISOString(),
  }),
  makeTask({
    id: "inbox-3",
    text: "\uC6B4\uB3D9 \uB8E8\uD2F4 \uBCC0\uACBD \uAC80\uD1A0",
    createdAt: subHours(now, 2).toISOString(),
  }),
  makeTask({
    id: "inbox-4",
    text: "\uBE14\uB85C\uADF8 \uAE00 \uC544\uC774\uB514\uC5B4 \uBE0C\uB808\uC778\uC2A4\uD1A0\uBC0D",
    createdAt: subHours(now, 5).toISOString(),
  }),
  makeTask({
    id: "inbox-5",
    text: "API \uC751\uB2F5 \uC18D\uB3C4 \uAC1C\uC120 \uBC29\uC548 \uBA54\uBAA8",
    createdAt: subDays(now, 1).toISOString(),
  }),
  makeTask({
    id: "inbox-6",
    text: "\uC8FC\uAC04 \uD68C\uACE0 \uC791\uC131",
    createdAt: subDays(now, 1).toISOString(),
    completedAt: subHours(now, 3).toISOString(),
  }),
  makeTask({
    id: "inbox-7",
    text: "\uC0C8 \uB178\uD2B8\uBD81 \uC0AC\uC591 \uBE44\uAD50",
    createdAt: subDays(now, 2).toISOString(),
  }),
  // Moved to board example
  makeTask({
    id: "inbox-8",
    text: "Q1 OKR \uBB38\uC11C \uC791\uC131 (\uCB78\uBC18 \uC774\uB3D9\uB428)",
    createdAt: subDays(now, 3).toISOString(),
    movedToBoard: true,
    roleId: "role-1",
    columnStatus: "to_be_processed",
  }),
];

// --- Kanban Tasks (~24 tasks: 3 roles x 4 columns x 2-3 each) ---
function makeKanbanTask(
  id: string,
  text: string,
  roleId: string,
  columnStatus: ColumnStatus,
  position: number,
  extras?: Partial<Task>,
): Task {
  return makeTask({
    id,
    text,
    roleId,
    columnStatus,
    position,
    movedToBoard: true,
    createdAt: subDays(now, Math.floor(Math.random() * 14)).toISOString(),
    ...extras,
  });
}

export const dummyKanbanTasks: Task[] = [
  // Role: 업무 (role-1)
  makeKanbanTask("kanban-1", "Q1 OKR \uBB38\uC11C \uC791\uC131", "role-1", "to_be_processed", 0, {
    estimatedMin: 120,
    quarterGoalId: "goal-1",
  }),
  makeKanbanTask("kanban-2", "\uCF54\uB4DC \uB9AC\uBDF0 \uD504\uB85C\uC138\uC2A4 \uAC1C\uC120", "role-1", "to_be_processed", 1, {
    estimatedMin: 90,
  }),
  makeKanbanTask("kanban-3", "\uC2A4\uD504\uB9B0\uD2B8 \uD68C\uACE0 \uC900\uBE44", "role-1", "waiting", 0, {
    estimatedMin: 60,
  }),
  makeKanbanTask("kanban-4", "API \uC5D4\uB4DC\uD3EC\uC778\uD2B8 \uBB38\uC11C\uD654", "role-1", "waiting", 1, {
    estimatedMin: 90,
    quarterGoalId: "goal-1",
  }),
  makeKanbanTask("kanban-5", "\uBC84\uADF8 \uD2B8\uB9AC\uC544\uC9C0 \uBBF8\uD305", "role-1", "in_progress", 0, {
    estimatedMin: 45,
  }),
  makeKanbanTask(
    "kanban-6",
    "\uC2E0\uADDC \uD300\uC6D0 \uC628\uBCF4\uB529 \uC790\uB8CC \uC791\uC131",
    "role-1",
    "in_progress",
    1,
    { estimatedMin: 120, quarterGoalId: "goal-1" },
  ),
  makeKanbanTask("kanban-7", "\uC8FC\uAC04 \uB9AC\uD3EC\uD2B8 \uC81C\uCD9C", "role-1", "done", 0, {
    completedAt: subDays(now, 1).toISOString(),
    estimatedMin: 30,
  }),
  makeKanbanTask("kanban-8", "\uD300 \uBBF8\uD305 \uB178\uD2B8 \uC815\uB9AC", "role-1", "done", 1, {
    completedAt: subDays(now, 2).toISOString(),
    estimatedMin: 20,
  }),

  // Role: 사이드 프로젝트 (role-2)
  makeKanbanTask("kanban-9", "README \uC791\uC131", "role-2", "to_be_processed", 0, {
    estimatedMin: 60,
    quarterGoalId: "goal-2",
  }),
  makeKanbanTask("kanban-10", "CI/CD \uD30C\uC774\uD504\uB77C\uC778 \uC124\uC815", "role-2", "to_be_processed", 1, {
    estimatedMin: 180,
    quarterGoalId: "goal-2",
  }),
  makeKanbanTask("kanban-11", "UI \uCEF4\uD3EC\uB10C\uD2B8 \uB77C\uC774\uBE0C\uB7EC\uB9AC \uC870\uC0AC", "role-2", "to_be_processed", 2, {
    estimatedMin: 90,
  }),
  makeKanbanTask("kanban-12", "\uB370\uC774\uD130\uBCA0\uC774\uC2A4 \uC2A4\uD0A4\uB9C8 \uC124\uACC4", "role-2", "waiting", 0, {
    estimatedMin: 120,
    quarterGoalId: "goal-2",
  }),
  makeKanbanTask("kanban-13", "\uC778\uC99D \uBAA8\uB4C8 \uAD6C\uD604", "role-2", "waiting", 1, {
    estimatedMin: 240,
    quarterGoalId: "goal-2",
  }),
  makeKanbanTask("kanban-14", "\uB79C\uB529 \uD398\uC774\uC9C0 \uB514\uC790\uC778", "role-2", "in_progress", 0, {
    estimatedMin: 180,
    quarterGoalId: "goal-2",
  }),
  makeKanbanTask("kanban-15", "\uD504\uB85C\uC81D\uD2B8 \uCD08\uAE30 \uC138\uD305", "role-2", "done", 0, {
    completedAt: subDays(now, 3).toISOString(),
    estimatedMin: 60,
    quarterGoalId: "goal-2",
  }),
  makeKanbanTask("kanban-16", "\uAE30\uC220 \uC2A4\uD0DD \uC120\uC815", "role-2", "done", 1, {
    completedAt: subDays(now, 5).toISOString(),
    estimatedMin: 90,
  }),

  // Role: 생활 (role-3)
  makeKanbanTask("kanban-17", "\uAC74\uAC15\uAC80\uC9C4 \uC608\uC57D", "role-3", "to_be_processed", 0, {
    estimatedMin: 15,
  }),
  makeKanbanTask("kanban-18", "\uB3C5\uC11C \uBAA9\uB85D \uC815\uB9AC", "role-3", "to_be_processed", 1, {
    estimatedMin: 30,
    quarterGoalId: "goal-3",
  }),
  makeKanbanTask("kanban-19", "\uC8FC\uB9D0 \uC2DD\uB2E8 \uACC4\uD68D", "role-3", "waiting", 0, {
    estimatedMin: 30,
  }),
  makeKanbanTask("kanban-20", "\uC6B4\uB3D9 \uACC4\uD68D \uC218\uB9BD", "role-3", "waiting", 1, {
    estimatedMin: 20,
    quarterGoalId: "goal-3",
  }),
  makeKanbanTask("kanban-21", "\uC9D1 \uC815\uB9AC \uBC0F \uCCAD\uC18C", "role-3", "in_progress", 0, {
    estimatedMin: 120,
  }),
  makeKanbanTask("kanban-22", "\uAC00\uACC4\uBD80 \uC815\uB9AC", "role-3", "in_progress", 1, {
    estimatedMin: 30,
  }),
  makeKanbanTask("kanban-23", "\uC628\uB77C\uC778 \uAC15\uC758 \uC218\uAC15", "role-3", "done", 0, {
    completedAt: subDays(now, 1).toISOString(),
    estimatedMin: 60,
    quarterGoalId: "goal-3",
  }),
  makeKanbanTask("kanban-24", "\uCE58\uACFC \uC608\uC57D", "role-3", "done", 1, {
    completedAt: subDays(now, 4).toISOString(),
    estimatedMin: 10,
  }),
];

// --- Time Blocks (today) ---
export const dummyTimeBlocks: TimeBlock[] = [
  {
    id: "tb-1",
    taskId: "kanban-5",
    date: todayStr,
    startTime: "09:00",
    endTime: "10:00",
    label: "\uBC84\uADF8 \uD2B8\uB9AC\uC544\uC9C0 \uBBF8\uD305",
    roleId: "role-1",
  },
  {
    id: "tb-2",
    taskId: "kanban-14",
    date: todayStr,
    startTime: "10:30",
    endTime: "12:00",
    label: "\uB79C\uB529 \uD398\uC774\uC9C0 \uB514\uC790\uC778",
    roleId: "role-2",
  },
  {
    id: "tb-3",
    taskId: "kanban-6",
    date: todayStr,
    startTime: "13:00",
    endTime: "14:30",
    label: "\uC628\uBCF4\uB529 \uC790\uB8CC \uC791\uC131",
    roleId: "role-1",
  },
  {
    id: "tb-4",
    taskId: "kanban-21",
    date: todayStr,
    startTime: "15:00",
    endTime: "16:00",
    label: "\uC9D1 \uC815\uB9AC \uBC0F \uCCAD\uC18C",
    roleId: "role-3",
  },
];

// --- Quarter Goals (2026 Q1) ---
export const dummyQuarterGoals: QuarterGoal[] = [
  {
    id: "goal-1",
    year: 2026,
    quarter: 1,
    title: "\uD300 \uC0DD\uC0B0\uC131 20% \uD5A5\uC0C1",
    description: "\uD504\uB85C\uC138\uC2A4 \uAC1C\uC120\uACFC \uC790\uB3D9\uD654\uB97C \uD1B5\uD574 \uD300 \uC804\uCCB4 \uC0DD\uC0B0\uC131\uC744 \uB192\uC778\uB2E4.",
    progress: 50,
    position: 0,
  },
  {
    id: "goal-2",
    year: 2026,
    quarter: 1,
    title: "\uC0AC\uC774\uB4DC \uD504\uB85C\uC81D\uD2B8 MVP \uCD9C\uC2DC",
    description: "3\uC6D4\uAE4C\uC9C0 \uD575\uC2EC \uAE30\uB2A5\uC744 \uAC16\uCD98 MVP\uB97C \uBC30\uD3EC\uD55C\uB2E4.",
    progress: 30,
    position: 1,
  },
  {
    id: "goal-3",
    year: 2026,
    quarter: 1,
    title: "\uAC74\uAC15\uD55C \uC0DD\uD65C \uC2B5\uAD00 \uB9CC\uB4E4\uAE30",
    description: "\uC8FC 3\uD68C \uC6B4\uB3D9, \uB9E4\uC77C 30\uBD84 \uB3C5\uC11C \uC2B5\uAD00\uC744 \uC815\uCC29\uC2DC\uD0A8\uB2E4.",
    progress: 60,
    position: 2,
  },
];

// --- Working Memory (singleton) ---
export const dummyWorkingMemory: WorkingMemory = {
  id: "wm-1",
  content:
    "- \uB0B4\uC77C \uC2A4\uD504\uB9B0\uD2B8 \uD68C\uACE0 \uC804\uC5D0 \uC9C0\uB09C \uC2A4\uD504\uB9B0\uD2B8 \uB370\uC774\uD130 \uC900\uBE44\uD560 \uAC83\n- \uC0AC\uC774\uB4DC \uD504\uB85C\uC81D\uD2B8 DB \uC2A4\uD0A4\uB9C8 \uB9AC\uBDF0 \uD53C\uB4DC\uBC31 \uBC18\uC601 \uD544\uC694\n- \uC8FC\uB9D0\uC5D0 \uC6B4\uB3D9 \uB8E8\uD2F4 \uBCC0\uACBD \uC2DC\uB3C4\uD574\uBCF4\uAE30",
  updatedAt: subHours(now, 1).toISOString(),
};

// --- Weekly Plans ---
export const dummyWeeklyPlans: WeeklyPlan[] = [
  {
    id: "wp-1",
    weekStart: format(thisWeekStart, "yyyy-MM-dd"),
    content: `<h2>\uC774\uBC88 \uC8FC \uACC4\uD68D</h2>
<p><strong>\uC5C5\uBB34</strong></p>
<ul>
  <li>\uC2A4\uD504\uB9B0\uD2B8 \uD68C\uACE0 \uC900\uBE44 \uBC0F \uC9C4\uD589</li>
  <li>API \uC5D4\uB4DC\uD3EC\uC778\uD2B8 \uBB38\uC11C\uD654 \uC644\uB8CC</li>
  <li>\uC2E0\uADDC \uD300\uC6D0 \uC628\uBCF4\uB529 \uC790\uB8CC 1\uCC28 \uC644\uC131</li>
</ul>
<p><strong>\uC0AC\uC774\uB4DC \uD504\uB85C\uC81D\uD2B8</strong></p>
<ul>
  <li>DB \uC2A4\uD0A4\uB9C8 \uC124\uACC4 \uD655\uC815</li>
  <li>\uB79C\uB529 \uD398\uC774\uC9C0 \uB514\uC790\uC778 \uCD08\uC548</li>
</ul>
<p><strong>\uC0DD\uD65C</strong></p>
<ul>
  <li>\uC8FC 3\uD68C \uC6B4\uB3D9 (\uC6D4/\uC218/\uAE08)</li>
  <li>\uB3C5\uC11C: \uB525 \uC6CC\uD06C 3\uC7A5\uAE4C\uC9C0</li>
</ul>`,
    createdAt: thisWeekStart.toISOString(),
    updatedAt: subHours(now, 4).toISOString(),
  },
  {
    id: "wp-2",
    weekStart: format(lastWeekStart, "yyyy-MM-dd"),
    content: `<h2>\uC9C0\uB09C \uC8FC \uACC4\uD68D</h2>
<p><strong>\uC5C5\uBB34</strong></p>
<ul>
  <li>\uC8FC\uAC04 \uB9AC\uD3EC\uD2B8 \uC791\uC131 \u2705</li>
  <li>\uD300 \uBBF8\uD305 \uB178\uD2B8 \uC815\uB9AC \u2705</li>
  <li>\uCF54\uB4DC \uB9AC\uBDF0 3\uAC74 \uCC98\uB9AC</li>
</ul>
<p><strong>\uC0AC\uC774\uB4DC \uD504\uB85C\uC81D\uD2B8</strong></p>
<ul>
  <li>\uD504\uB85C\uC81D\uD2B8 \uCD08\uAE30 \uC138\uD305 \u2705</li>
  <li>\uAE30\uC220 \uC2A4\uD0DD \uC120\uC815 \u2705</li>
</ul>
<p><strong>\uC0DD\uD65C</strong></p>
<ul>
  <li>\uC628\uB77C\uC778 \uAC15\uC758 \uC218\uAC15 \u2705</li>
  <li>\uCE58\uACFC \uBC29\uBB38 \u2705</li>
</ul>`,
    createdAt: lastWeekStart.toISOString(),
    updatedAt: subDays(now, 7).toISOString(),
  },
];
