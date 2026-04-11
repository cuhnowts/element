import { CalendarDays, Clock, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { isDueSoon, isOverdue } from "@/lib/date-utils";
import { RecurrenceIndicator } from "./RecurrenceIndicator";

interface SchedulingBadgesProps {
  dueDate: string | null;
  scheduledDate: string | null;
  scheduledTime: string | null;
  durationMinutes: number | null;
  recurrenceRule: string | null;
  isBacklog?: boolean;
}

function formatDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function getUrgencyVariant(
  dueDate: string,
  isBacklog: boolean,
): "destructive" | "warning" | "outline" {
  if (isBacklog) return "outline";
  if (isOverdue(dueDate)) return "destructive";
  if (isDueSoon(dueDate)) return "warning";
  return "outline";
}

function getDueDateLabel(dueDate: string, isBacklog: boolean): string {
  if (isBacklog) return formatDate(dueDate);
  if (isOverdue(dueDate)) return `Overdue - ${formatDate(dueDate)}`;
  if (isDueSoon(dueDate)) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(`${dueDate}T00:00:00`);
    const diffDays = Math.round((due.getTime() - today.getTime()) / 86400000);
    if (diffDays === 0) return "Due today";
    if (diffDays === 1) return "Due tomorrow";
    return `Due ${new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(due)}`;
  }
  return formatDate(dueDate);
}

function formatScheduled(scheduledDate: string | null, scheduledTime: string | null): string {
  const parts: string[] = [];

  if (scheduledDate) {
    const date = new Date(`${scheduledDate}T00:00:00`);
    parts.push(new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date));
  }

  if (scheduledTime) {
    // Convert 24h "HH:MM" to 12h format
    const [h, m] = scheduledTime.split(":").map(Number);
    const period = h >= 12 ? "PM" : "AM";
    const hour12 = h % 12 || 12;
    parts.push(`${hour12}:${m.toString().padStart(2, "0")} ${period}`);
  }

  return parts.join(" ");
}

function formatDuration(minutes: number): string {
  if (minutes >= 60 && minutes % 60 === 0) {
    return `${minutes / 60}h`;
  }
  return `${minutes}m`;
}

export function SchedulingBadges({
  dueDate,
  scheduledDate,
  scheduledTime,
  durationMinutes,
  recurrenceRule,
  isBacklog = false,
}: SchedulingBadgesProps) {
  if (!dueDate && !scheduledDate && !scheduledTime && !durationMinutes && !recurrenceRule) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {dueDate && (
        <Badge variant={getUrgencyVariant(dueDate, isBacklog)}>
          <CalendarDays className="size-4 mr-1" />
          {getDueDateLabel(dueDate, isBacklog)}
        </Badge>
      )}

      {(scheduledDate || scheduledTime) && (
        <Badge variant="outline">
          <Clock className="size-4 mr-1" />
          {formatScheduled(scheduledDate, scheduledTime)}
        </Badge>
      )}

      {durationMinutes && (
        <Badge variant="secondary">
          <Timer className="size-4 mr-1" />
          {formatDuration(durationMinutes)}
        </Badge>
      )}

      {recurrenceRule && (
        <Badge variant="secondary">
          <RecurrenceIndicator rule={recurrenceRule} />
        </Badge>
      )}
    </div>
  );
}

const TIER_CONFIG: Record<string, { label: string; variant: "secondary" | "outline" }> = {
  quick: { label: "Quick", variant: "secondary" },
  medium: { label: "Medium", variant: "outline" },
  full: { label: "GSD", variant: "outline" },
};

export function TierBadge({ tier }: { tier: string }) {
  const config = TIER_CONFIG[tier];
  if (!config) return null;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

interface CapacityStatRowProps {
  daysLeft: number;
  hoursAvailable: number;
  hoursNeeded: number;
  unestimatedCount: number;
  status: "onTrack" | "tight" | "overCapacity";
}

const STATUS_COLOR: Record<string, string> = {
  onTrack: "text-green-500",
  tight: "text-amber-500",
  overCapacity: "text-red-500",
};

export function CapacityStatRow({
  daysLeft,
  hoursAvailable,
  hoursNeeded,
  unestimatedCount,
  status,
}: CapacityStatRowProps) {
  const colorClass = STATUS_COLOR[status] ?? "text-muted-foreground";
  const hoursAvailRounded = Math.round(hoursAvailable * 10) / 10;
  const hoursNeededRounded = Math.round(hoursNeeded * 10) / 10;

  return (
    <div
      className={`flex items-center gap-2 text-sm ${colorClass}`}
      role="status"
      aria-label={`Goal capacity: ${daysLeft} days left, ${hoursAvailRounded} hours available, ${hoursNeededRounded} hours needed`}
    >
      <span>{daysLeft}d left</span>
      <span>{"\u00B7"}</span>
      <span>{hoursAvailRounded}h available</span>
      <span>{"\u00B7"}</span>
      <span>
        {hoursNeededRounded}h needed
        {unestimatedCount > 0 && (
          <span className="text-muted-foreground ml-1 text-xs">
            ({unestimatedCount} task{unestimatedCount > 1 ? "s" : ""} unestimated)
          </span>
        )}
      </span>
    </div>
  );
}
