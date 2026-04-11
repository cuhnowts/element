export type BriefingTag =
  | "overdue"
  | "approaching-deadline"
  | "blocked"
  | "on-track"
  | "recently-completed";

export interface BriefingProject {
  name: string;
  projectId?: string;
  tags: BriefingTag[];
  blockers: string[];
  deadlines: string[];
  wins: string[];
  goalName?: string;
  goalProgressPercent?: number;
}

export interface BriefingGoal {
  goalName: string;
  projectName: string;
  progressPercent: number;
  daysRemaining: number | null;
}

export interface CarryoverItem {
  taskTitle: string;
  goalName: string;
  taskId?: string;
}

export interface DeadlineConflict {
  goalName: string;
  hoursNeeded: number;
  hoursAvailable: number;
}

export interface TimeContext {
  meetingCount: number;
  availableHours: number;
  workdayHours: number;
}

export interface BriefingJSON {
  summary: string;
  projects: BriefingProject[];
  goals?: BriefingGoal[];
  carryover?: CarryoverItem[];
  conflicts?: DeadlineConflict[];
  timeContext?: TimeContext;
}

export type BriefingStatus = "idle" | "loading" | "streaming" | "complete" | "error";
