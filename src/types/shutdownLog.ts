/** Shutdown 프로세스 기록 */
export interface ShutdownLog {
  id: string;
  /** 날짜 (YYYY-MM-DD) */
  date: string;
  completedAt: string;
  /** 인박스 비우기 완료 여부 */
  inboxCleared: boolean;
  /** 내일 타임블록 계획 여부 */
  tomorrowPlanned: boolean;
  /** 워킹 메모리 정리 여부 */
  workingMemoryCleared: boolean;
}
