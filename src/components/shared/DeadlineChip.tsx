import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getDeadlineUrgency, type DeadlineUrgency } from "@/lib/date-utils";
import { cn } from "@/lib/utils";

interface DeadlineChipProps {
  deadline: string | null; // ISO date string "yyyy-MM-dd" or null
  onDeadlineChange: (date: string | null) => void;
}

const urgencyClasses: Record<DeadlineUrgency, string> = {
  normal: "text-muted-foreground",
  "due-soon": "text-amber-500",
  overdue: "text-destructive",
};

export function DeadlineChip({ deadline, onDeadlineChange }: DeadlineChipProps) {
  const [open, setOpen] = useState(false);

  const urgency = deadline ? getDeadlineUrgency(deadline) : null;
  const colorClass = urgency ? urgencyClasses[urgency] : "text-muted-foreground";

  const handleSelect = (date: Date | undefined) => {
    if (date) {
      onDeadlineChange(format(date, "yyyy-MM-dd"));
    } else {
      onDeadlineChange(null);
    }
    setOpen(false);
  };

  const selectedDate = deadline ? parseISO(deadline) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "inline-flex items-center gap-1 text-sm shrink-0 hover:opacity-80 transition-opacity",
          colorClass,
        )}
        aria-label={
          deadline
            ? `Deadline: ${format(parseISO(deadline), "MMM d, yyyy")}`
            : "Set deadline"
        }
      >
        <CalendarDays size={14} />
        <span>
          {deadline ? format(parseISO(deadline), "MMM d") : "Set deadline"}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={handleSelect}
          initialFocus
        />
        {deadline && (
          <div className="border-t px-3 py-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-destructive"
              onClick={() => {
                onDeadlineChange(null);
                setOpen(false);
              }}
            >
              Clear deadline
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
