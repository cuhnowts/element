import { Progress } from "@/components/ui/progress";
import type { BriefingGoal } from "@/types/briefing";

function formatDaysRemaining(days: number | null): string {
  if (days === null) return "";
  if (days < 0) return `Overdue by ${Math.abs(days)} days`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `${days} days left`;
}

function getDaysColor(days: number | null): string {
  if (days === null) return "text-muted-foreground";
  if (days < 0) return "text-destructive-foreground";
  if (days <= 3) return "text-amber-500";
  return "text-chart-2";
}

interface GoalSummaryRowProps {
  goal: BriefingGoal;
}

export function GoalSummaryRow({ goal }: GoalSummaryRowProps) {
  const daysText = formatDaysRemaining(goal.daysRemaining);
  const daysColor = getDaysColor(goal.daysRemaining);

  return (
    <li role="listitem" className="flex items-center gap-2">
      <span className="flex-1 truncate text-sm">{goal.goalName}</span>
      <div className="w-24">
        <Progress value={goal.progressPercent} aria-label={`${goal.goalName} progress`} />
      </div>
      {daysText && (
        <span className={`w-20 text-right text-xs ${daysColor}`}>
          {daysText}
        </span>
      )}
    </li>
  );
}
