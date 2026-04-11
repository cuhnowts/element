import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { DeadlineConflict } from "@/types/briefing";

interface DeadlineRiskBannerProps {
  conflicts: DeadlineConflict[] | undefined;
}

export function DeadlineRiskBanner({ conflicts }: DeadlineRiskBannerProps) {
  if (!conflicts || conflicts.length === 0) return null;

  return (
    <Card className="border-l-4 border-destructive p-4" role="alert">
      <div className="flex items-center gap-1">
        <AlertTriangle className="h-4 w-4 text-destructive-foreground" />
        <span className="text-sm font-semibold">Deadline Risk</span>
      </div>
      <div className="mt-1">
        {conflicts.map((c) => (
          <p key={c.goalName} className="text-sm">
            {c.goalName} needs ~{c.hoursNeeded}hrs but only {c.hoursAvailable}hrs available today
          </p>
        ))}
      </div>
    </Card>
  );
}
