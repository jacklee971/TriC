/** 역할 (삶의 영역: 개발, 사이드프로젝트, 생활 등) */
export interface Role {
  id: string;
  name: string;
  /** HEX 색상 코드 */
  color: string;
  /** 정렬 순서 (fractional indexing) */
  position: number | null;
}

export interface CreateRoleInput {
  name: string;
  color: string;
  position?: number;
}
