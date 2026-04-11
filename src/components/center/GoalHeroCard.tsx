import { Pencil, Target } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { DeadlineChip } from "@/components/shared/DeadlineChip";
import { CapacityStatRow } from "@/components/shared/SchedulingBadges";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/tauri";
import { useStore } from "@/stores";
import { deadlineDisplay, type UrgencyTier } from "./projectDetailUtils";

const URGENCY_CLASSES: Record<UrgencyTier, string> = {
  normal: "text-muted-foreground",
  "due-soon": "text-amber-500",
  overdue: "text-destructive-foreground",
};

interface GoalHeroCardProps {
  projectId: string;
  goal: string;
  goalDeadline: string | null;
  progress: { complete: number; total: number };
}

export function GoalHeroCard({ projectId, goal, goalDeadline, progress }: GoalHeroCardProps) {
  const [localGoal, setLocalGoal] = useState(goal);
  const [isEditing, setIsEditing] = useState(false);
  const goalTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deadlineTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Capacity projection selectors (stable individual fields per zustand best practices)
  const loadCapacityProjection = useStore((s) => s.loadCapacityProjection);
  const daysRemaining = useStore((s) => s.capacityProjections[projectId]?.daysRemaining);
  const hoursAvailable = useStore((s) => s.capacityProjections[projectId]?.hoursAvailable);
  const hoursNeeded = useStore((s) => s.capacityProjections[projectId]?.hoursNeeded);
  const unestimatedTaskCount = useStore(
    (s) => s.capacityProjections[projectId]?.unestimatedTaskCount,
  );
  const capacityStatus = useStore((s) => s.capacityProjections[projectId]?.status);

  // Load capacity projection when projectId changes
  useEffect(() => {
    loadCapacityProjection(projectId);
  }, [projectId, loadCapacityProjection]);

  // Sync localGoal from prop when projectId changes
  useEffect(() => {
    setLocalGoal(goal);
  }, [goal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (goalTimer.current) clearTimeout(goalTimer.current);
      if (deadlineTimer.current) clearTimeout(deadlineTimer.current);
    };
  }, []);

  const handleGoalSave = (value: string) => {
    if (goalTimer.current) clearTimeout(goalTimer.current);
    goalTimer.current = setTimeout(async () => {
      await api.updateProjectGoal(projectId, value);
      await useStore.getState().loadProjects();
    }, 800);
  };

  const handleDeadlineChange = (date: string | null) => {
    if (deadlineTimer.current) clearTimeout(deadlineTimer.current);
    deadlineTimer.current = setTimeout(async () => {
      await api.updateProjectGoalDeadline(projectId, date);
      await useStore.getState().loadProjects();
    }, 800);
  };

  const handleBlur = () => {
    setIsEditing(false);
    handleGoalSave(localGoal);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      setLocalGoal(goal);
      setIsEditing(false);
    }
  };

  const enterEditMode = () => {
    setIsEditing(true);
  };

  const dl = useMemo(() => deadlineDisplay(goalDeadline), [goalDeadline]);

  const isEmpty = !localGoal;

  return (
    <Card className="group p-4" role="region" aria-label="Project goal">
      <div className="flex items-center gap-3">
        <Target size={16} className="text-muted-foreground shrink-0" />

        {isEditing ? (
          <Input
            autoFocus
            value={localGoal}
            onChange={(e) => setLocalGoal(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            aria-label="Project goal"
            className="flex-1 text-base border-none shadow-none px-0 focus-visible:ring-0 bg-transparent"
            placeholder="Set a project goal..."
          />
        ) : isEmpty ? (
          // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: interactive element with click handler
          <span
            className="flex-1 text-base text-muted-foreground cursor-pointer"
            onClick={enterEditMode}
          >
            Set a project goal...
          </span>
        ) : (
          <span className="flex-1 text-base text-foreground">{localGoal}</span>
        )}

        <DeadlineChip deadline={goalDeadline} onDeadlineChange={handleDeadlineChange} />

        {!isEditing && (
          <Button
            variant="ghost"
            size="icon"
            className="opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label="Edit goal"
            onClick={enterEditMode}
          >
            <Pencil size={14} />
          </Button>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuenow={progress.complete}
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-label="Goal progress"
        className="mt-3 h-1 w-full rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{
            width: progress.total > 0 ? `${(progress.complete / progress.total) * 100}%` : "0%",
          }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="font-semibold">
          {progress.complete}/{progress.total} tasks
        </span>
        {dl && <span className={URGENCY_CLASSES[dl.urgency]}>{dl.text}</span>}
      </div>
      {!isEditing &&
        daysRemaining != null &&
        hoursAvailable != null &&
        hoursNeeded != null &&
        capacityStatus && (
          <div className="mt-2">
            <CapacityStatRow
              daysLeft={daysRemaining}
              hoursAvailable={hoursAvailable}
              hoursNeeded={hoursNeeded}
              unestimatedCount={unestimatedTaskCount ?? 0}
              status={capacityStatus}
            />
          </div>
        )}
    </Card>
  );
}
