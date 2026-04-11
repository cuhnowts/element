import type { Phase, Task, TaskPriority } from "@/lib/types";

const PRIORITY_ORDER: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function findActivePhase(phases: Phase[], tasks: Task[]): Phase | null {
  const sorted = [...phases].sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    sorted.find((phase) => {
      const phaseTasks = tasks.filter((t) => t.phaseId === phase.id);
      return phaseTasks.some((t) => t.status !== "complete" && t.status !== "skipped");
    }) ?? null
  );
}

export function sortTasksForFlatList(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const pDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (pDiff !== 0) return pDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export type UrgencyTier = "normal" | "due-soon" | "overdue";

export function deadlineDisplay(
  deadline: string | null,
): { text: string; urgency: UrgencyTier } | null {
  if (!deadline) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  // Parse date-only strings (YYYY-MM-DD) as local dates to avoid UTC shift
  const parts = deadline.split("-");
  const due =
    parts.length === 3
      ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      : new Date(deadline);
  due.setHours(0, 0, 0, 0);
  const diffDays = Math.round((due.getTime() - now.getTime()) / 86400000);
  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    return { text: `Overdue by ${abs} day${abs !== 1 ? "s" : ""}`, urgency: "overdue" };
  }
  if (diffDays === 0) return { text: "Due today", urgency: "due-soon" };
  if (diffDays === 1) return { text: "Due tomorrow", urgency: "due-soon" };
  if (diffDays <= 3) return { text: `${diffDays} days left`, urgency: "due-soon" };
  return { text: `${diffDays} days left`, urgency: "normal" };
}
