import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import type { Task } from "@/lib/types";
import { CatchUpTaskRow } from "./CatchUpTaskRow";

interface CatchUpProjectGroupProps {
  projectName: string;
  tasks: Task[];
  onSkip: (taskId: string) => void;
  onReschedule: (taskId: string, date: string) => void;
  onKeep: (taskId: string) => void;
  onSkipAll: (taskIds: string[]) => void;
  onRescheduleAll: (taskIds: string[], date: string) => void;
}

export function CatchUpProjectGroup({
  projectName,
  tasks,
  onSkip,
  onReschedule,
  onKeep,
  onSkipAll,
  onRescheduleAll,
}: CatchUpProjectGroupProps) {
  const today = format(new Date(), "yyyy-MM-dd");
  const taskIds = tasks.map((t) => t.id);

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 py-2">
        <span className="text-sm font-semibold flex-1">{projectName}</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onRescheduleAll(taskIds, today)}
        >
          Reschedule all
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onSkipAll(taskIds)}
        >
          Skip all
        </Button>
      </div>
      <div>
        {tasks.map((task) => (
          <CatchUpTaskRow
            key={task.id}
            task={task}
            onSkip={onSkip}
            onReschedule={onReschedule}
            onKeep={onKeep}
          />
        ))}
      </div>
    </div>
  );
}
