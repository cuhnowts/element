export type BlockType = "work" | "meeting" | "buffer";

export interface ScheduleBlock {
  id: string;
  scheduleDate: string;
  blockType: BlockType;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  taskId?: string;
  taskTitle?: string;
  taskPriority?: string;
  eventTitle?: string;
  isConfirmed: boolean;
  isContinuation: boolean;
}

export interface WorkHoursConfig {
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  workDays: string[]; // ["mon", "tue", ...]
  bufferMinutes: number;
  minBlockMinutes: number;
}

export type CapacityStatus = "onTrack" | "tight" | "overCapacity";

export interface CapacityProjection {
  daysRemaining: number;
  hoursAvailable: number;
  hoursNeeded: number;
  unestimatedTaskCount: number;
  status: CapacityStatus;
}

export type ExecutionTier = "quick" | "medium" | "full";

export interface MeetingLoadSummary {
  totalWorkMinutes: number;
  meetingMinutes: number;
  meetingPercentage: number;
  isHeavy: boolean;
}

/** Wrapper for generate_schedule Tauri command response (added in Plan 02). */
export interface ScheduleResponse {
  blocks: ScheduleBlock[];
  deferredCount: number;
  isHeavyMeetingDay: boolean;
}
