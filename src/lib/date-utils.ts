import { differenceInCalendarDays, parseISO, startOfDay } from "date-fns";

const DUE_SOON_THRESHOLD = 2;

export function isOverdue(dueDate: string): boolean {
  const today = startOfDay(new Date());
  const due = startOfDay(parseISO(dueDate));
  return due < today;
}

export function isDueSoon(dueDate: string): boolean {
  const today = startOfDay(new Date());
  const due = startOfDay(parseISO(dueDate));
  const diff = differenceInCalendarDays(due, today);
  return diff >= 0 && diff <= DUE_SOON_THRESHOLD;
}

export function isBacklogPhase(sortOrder: number): boolean {
  return sortOrder >= 999;
}

const DEADLINE_DUE_SOON_DAYS = 3; // D-02: "within 3 days" for goal deadlines

export function isDeadlineDueSoon(deadline: string): boolean {
  const today = startOfDay(new Date());
  const due = startOfDay(parseISO(deadline));
  const diff = differenceInCalendarDays(due, today);
  return diff >= 0 && diff <= DEADLINE_DUE_SOON_DAYS;
}

export type DeadlineUrgency = "normal" | "due-soon" | "overdue";

export function getDeadlineUrgency(deadline: string): DeadlineUrgency {
  if (isOverdue(deadline)) return "overdue";
  if (isDeadlineDueSoon(deadline)) return "due-soon";
  return "normal";
}
