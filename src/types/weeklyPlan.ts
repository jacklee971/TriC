/** 주간 플래닝 */
export interface WeeklyPlan {
  id: string;
  /** 해당 주 월요일 (YYYY-MM-DD) */
  weekStart: string;
  /** Tiptap JSON + @멘션 콘텐츠 */
  content: string;
  createdAt: string;
  updatedAt: string | null;
}

/** 태스크 멘션 (역추적용) */
export interface TaskMention {
  id: string;
  taskId: string;
  weeklyPlanId: string;
  createdAt: string;
}
