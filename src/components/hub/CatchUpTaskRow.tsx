import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Task } from "@/lib/types";

interface CatchUpTaskRowProps {
  task: Task;
  onSkip: (taskId: string) => void;
  onReschedule: (taskId: string, date: string) => void;
  onKeep: (taskId: string) => void;
}

export function CatchUpTaskRow({ task, onSkip, onReschedule, onKeep }: CatchUpTaskRowProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const today = format(new Date(), "yyyy-MM-dd");

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      onReschedule(task.id, format(date, "yyyy-MM-dd"));
      setCalendarOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-2 py-1 px-2 hover:bg-secondary rounded-sm">
      <span className="flex-1 text-sm truncate" title={task.title}>
        {task.title}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => onSkip(task.id)}
        aria-label={`Skip ${task.title}`}
      >
        Skip
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => onReschedule(task.id, today)}
        aria-label={`Reschedule ${task.title} to today`}
      >
        Today
      </Button>
      <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Pick date for ${task.title}`}
            />
          }
        >
          <CalendarDays size={14} />
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar mode="single" onSelect={handleDateSelect} />
        </PopoverContent>
      </Popover>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => onKeep(task.id)}
        aria-label={`Keep ${task.title}`}
      >
        Keep
      </Button>
    </div>
  );
}
