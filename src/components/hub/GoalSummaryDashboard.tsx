import { Card } from "@/components/ui/card";
import type { BriefingGoal, TimeContext } from "@/types/briefing";
import { GoalSummaryRow } from "./GoalSummaryRow";

interface GoalSummaryDashboardProps {
  goals: BriefingGoal[];
  timeContext?: TimeContext;
}

function formatTimeContext(tc: TimeContext): string {
  const meetingPart = tc.meetingCount > 0
    ? `${tc.meetingCount} meeting${tc.meetingCount === 1 ? "" : "s"} today`
    : "No meetings";
  return `${meetingPart} - ~${tc.availableHours} hrs available`;
}

export function GoalSummaryDashboard({ goals, timeContext }: GoalSummaryDashboardProps) {
  if (goals.length === 0) return null;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Your Goals</span>
        {timeContext && (
          <span className="text-xs text-muted-foreground">
            {formatTimeContext(timeContext)}
          </span>
        )}
      </div>
      <ul role="list" className="mt-2 space-y-2">
        {goals.map((goal) => (
          <GoalSummaryRow key={goal.goalName} goal={goal} />
        ))}
      </ul>
    </Card>
  );
}
