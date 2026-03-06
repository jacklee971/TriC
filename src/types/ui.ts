/** 메인 탭 */
export type ActiveTab = "inbox" | "board";

/** 드래그 아이템 유형 */
export type DragItemType = "inbox-task" | "kanban-card" | "time-block";

/** 드래그 아이템 데이터 */
export interface DragItem {
  type: DragItemType;
  taskId: string;
}

/** 드롭 타겟 유형 */
export type DropTargetType = "kanban-column" | "time-slot" | "inbox";

/** 드롭 타겟 데이터 */
export interface DropTarget {
  type: DropTargetType;
  /** 칸반 컬럼 드롭 시 */
  roleId?: string;
  columnStatus?: string;
  /** 타임슬롯 드롭 시 */
  date?: string;
  startTime?: string;
}

/** 윈도우 라벨 */
export type WindowLabel = "main" | "inbox-popup" | "wm-popup";
