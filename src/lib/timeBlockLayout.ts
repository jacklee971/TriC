import type { TimeBlock } from "@/types";

export interface LayoutedTimeBlock extends TimeBlock {
  column: number;
  totalColumns: number;
}

function timeToMinutes(time: string): number {
  const parts = time.split(":").map(Number);
  const h = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  return h * 60 + m;
}

/**
 * Calculate overlapping layout for time blocks (Google Calendar style).
 * Groups overlapping blocks and assigns column/totalColumns for side-by-side display.
 */
export function calculateTimeBlockLayout(
  blocks: TimeBlock[],
): LayoutedTimeBlock[] {
  if (blocks.length === 0) return [];

  // Sort by start time
  const sorted = [...blocks].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
  );

  // Find overlapping groups
  const groups: TimeBlock[][] = [];
  const first = sorted[0]!;
  let currentGroup: TimeBlock[] = [first];
  let groupEnd = timeToMinutes(first.endTime);

  for (let i = 1; i < sorted.length; i++) {
    const block = sorted[i]!;
    const blockStart = timeToMinutes(block.startTime);
    if (blockStart < groupEnd) {
      // Overlaps with current group
      currentGroup.push(block);
      groupEnd = Math.max(groupEnd, timeToMinutes(block.endTime));
    } else {
      groups.push(currentGroup);
      currentGroup = [block];
      groupEnd = timeToMinutes(block.endTime);
    }
  }
  groups.push(currentGroup);

  // Assign columns within each group
  const result: LayoutedTimeBlock[] = [];
  for (const group of groups) {
    const totalColumns = group.length;
    group.forEach((block, idx) => {
      result.push({ ...block, column: idx, totalColumns });
    });
  }

  return result;
}
