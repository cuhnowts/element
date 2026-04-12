import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { api } from "@/lib/tauri";
import type { Task } from "@/lib/types";
import { CatchUpProjectGroup } from "./CatchUpProjectGroup";

interface CatchUpDialogProps {
  open: boolean;
  onClose: () => void;
  initialTasks: Task[];
  projectNames: Map<string, string>; // taskId -> projectName
}

export function CatchUpDialog({ open, onClose, initialTasks, projectNames }: CatchUpDialogProps) {
  const [visibleTaskIds, setVisibleTaskIds] = useState<Set<string>>(new Set());

  // Reset visible tasks when dialog opens
  useEffect(() => {
    if (open) {
      setVisibleTaskIds(new Set(initialTasks.map((t) => t.id)));
    }
  }, [open, initialTasks]);

  const removeTask = useCallback((taskId: string) => {
    setVisibleTaskIds((prev) => {
      const next = new Set(prev);
      next.delete(taskId);
      return next;
    });
  }, []);

  const removeTasks = useCallback((taskIds: string[]) => {
    setVisibleTaskIds((prev) => {
      const next = new Set(prev);
      for (const id of taskIds) next.delete(id);
      return next;
    });
  }, []);

  // Auto-close when all tasks resolved
  const visibleTasks = initialTasks.filter((t) => visibleTaskIds.has(t.id));
  useEffect(() => {
    if (open && visibleTasks.length === 0 && initialTasks.length > 0) {
      // Small delay so user sees the last task disappear
      const timer = setTimeout(onClose, 300);
      return () => clearTimeout(timer);
    }
  }, [open, visibleTasks.length, initialTasks.length, onClose]);

  const handleSkip = useCallback(
    async (taskId: string) => {
      removeTask(taskId);
      try {
        await api.updateTaskStatus(taskId, "skipped");
      } catch {
        // Task already removed from view -- non-critical
      }
    },
    [removeTask],
  );

  const handleReschedule = useCallback(
    async (taskId: string, date: string) => {
      removeTask(taskId);
      try {
        await api.updateTask(taskId, { dueDate: date, scheduledDate: date });
      } catch {
        // Non-critical
      }
    },
    [removeTask],
  );

  const handleKeep = useCallback(
    async (taskId: string) => {
      removeTask(taskId);
      try {
        // Clear due_date so the task no longer triggers the overdue query
        await api.updateTask(taskId, { dueDate: null });
      } catch {
        // Non-critical
      }
    },
    [removeTask],
  );

  const handleSkipAll = useCallback(
    async (taskIds: string[]) => {
      removeTasks(taskIds);
      for (const taskId of taskIds) {
        try {
          await api.updateTaskStatus(taskId, "skipped");
        } catch {
          // Non-critical
        }
      }
    },
    [removeTasks],
  );

  const handleRescheduleAll = useCallback(
    async (taskIds: string[], date: string) => {
      removeTasks(taskIds);
      for (const taskId of taskIds) {
        try {
          await api.updateTask(taskId, { dueDate: date, scheduledDate: date });
        } catch {
          // Non-critical
        }
      }
    },
    [removeTasks],
  );

  // Global bulk actions apply to all visible tasks
  const allVisibleIds = visibleTasks.map((t) => t.id);
  const today = format(new Date(), "yyyy-MM-dd");

  // Group visible tasks by project
  const grouped = new Map<string, { name: string; tasks: Task[] }>();
  for (const task of visibleTasks) {
    const name = projectNames.get(task.id) ?? "Unknown Project";
    const key = task.projectId ?? name;
    if (!grouped.has(key)) {
      grouped.set(key, { name, tasks: [] });
    }
    grouped.get(key)!.tasks.push(task);
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catch Up</DialogTitle>
          <DialogDescription>
            Review overdue and stale tasks to start fresh.
          </DialogDescription>
        </DialogHeader>

        {/* Global bulk action bar per D-09 */}
        <div className="flex gap-2 pb-4 border-b">
          <Button
            size="sm"
            onClick={() => handleRescheduleAll(allVisibleIds, today)}
            disabled={visibleTasks.length === 0}
          >
            Reschedule all to today
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSkipAll(allVisibleIds)}
            disabled={visibleTasks.length === 0}
          >
            Skip all
          </Button>
        </div>

        <ScrollArea className="max-h-[60vh]">
          {Array.from(grouped.entries()).map(([key, group]) => (
            <CatchUpProjectGroup
              key={key}
              projectName={group.name}
              tasks={group.tasks}
              onSkip={handleSkip}
              onReschedule={handleReschedule}
              onKeep={handleKeep}
              onSkipAll={handleSkipAll}
              onRescheduleAll={handleRescheduleAll}
            />
          ))}

          {visibleTasks.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              All caught up!
            </p>
          )}
        </ScrollArea>

        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
