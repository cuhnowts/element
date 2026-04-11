import type { Phase, Task } from "./types";

/**
 * Find the active phase for a project -- the first phase by sortOrder
 * where at least one task is not complete and not skipped.
 * If all phases are complete, returns the last phase.
 * If no phases exist, returns null.
 */
export function findActivePhase(phases: Phase[], tasks: Task[]): Phase | null {
  const sorted = [...phases].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const phase of sorted) {
    const phaseTasks = tasks.filter((t) => t.phaseId === phase.id);
    if (phaseTasks.length === 0) return phase; // Empty phase = active (not complete)
    const allDone = phaseTasks.every(
      (t) => t.status === "complete" || t.status === "skipped",
    );
    if (!allDone) return phase;
  }
  return sorted[sorted.length - 1] ?? null; // All complete, show last
}

/**
 * Compute progress percentage for the active phase.
 * Skipped tasks are excluded from both numerator and denominator (D-13).
 * Returns percent (0-100) and the active phase ID.
 */
export function computeActivePhaseProgress(
  phases: Phase[],
  tasks: Task[],
): { percent: number; activePhaseId: string | null } {
  const active = findActivePhase(phases, tasks);
  if (!active) return { percent: 0, activePhaseId: null };

  const phaseTasks = tasks.filter((t) => t.phaseId === active.id);
  const countable = phaseTasks.filter((t) => t.status !== "skipped");
  if (countable.length === 0) return { percent: 0, activePhaseId: active.id };

  const complete = countable.filter((t) => t.status === "complete").length;
  const percent = Math.round((complete / countable.length) * 100);
  return { percent, activePhaseId: active.id };
}
