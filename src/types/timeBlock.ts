/** 타임블록 */
export interface TimeBlock {
  id: string;
  /** 연결된 태스크 ID (직접 입력 블록은 null) */
  taskId: string | null;
  /** 날짜 (YYYY-MM-DD) */
  date: string;
  /** 시작 시간 (HH:MM) */
  startTime: string;
  /** 종료 시간 (HH:MM) */
  endTime: string;
  /** 직접 입력 블록 라벨 (taskId 없을 때 사용) */
  label: string | null;
  /** 역할 ID (색상 표시용) */
  roleId: string | null;
}

export interface CreateTimeBlockInput {
  taskId?: string;
  date: string;
  startTime: string;
  endTime: string;
  label?: string;
  roleId?: string;
}
