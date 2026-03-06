/** Quarter goal */
export interface QuarterGoal {
  id: string;
  year: number;
  quarter: number;
  title: string;
  description: string | null;
  /** Progress percentage (0~100) */
  progress: number;
  position: number | null;
}

export interface CreateQuarterGoalInput {
  year: number;
  quarter: number;
  title: string;
  description?: string;
}
