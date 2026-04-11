import { AlertTriangle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/tauri";
import type { Task } from "@/lib/types";
import { CatchUpDialog } from "./CatchUpDialog";

interface OverdueData {
  tasks: Task[];
  projectNames: Map<string, string>; // taskId -> projectName
  projectCount: number;
}

export function CatchUpBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [data, setData] = useState<OverdueData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOverdue = useCallback(async () => {
    try {
      const results = await api.listOverdueStaleTasks();
      if (results.length === 0) {
        setData(null);
      } else {
        const tasks: Task[] = [];
        const projectNames = new Map<string, string>();
        const projectSet = new Set<string>();
        for (const [task, projectName] of results) {
          tasks.push(task);
          projectNames.set(task.id, projectName);
          if (task.projectId) projectSet.add(task.projectId);
        }
        setData({ tasks, projectNames, projectCount: projectSet.size });
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverdue();
  }, [fetchOverdue]);

  const handleDialogClose = () => {
    setDialogOpen(false);
    setDismissed(true);
    // Refresh data in case tasks were resolved
    fetchOverdue();
  };

  if (loading || dismissed || !data || data.tasks.length === 0) return null;

  return (
    <>
      <div
        className="flex items-center gap-3 px-4 py-3 bg-card border-b"
        role="alert"
      >
        <AlertTriangle size={16} className="text-amber-500 shrink-0" />
        <span className="text-sm flex-1">
          You have {data.tasks.length} overdue task{data.tasks.length === 1 ? "" : "s"} across{" "}
          {data.projectCount} project{data.projectCount === 1 ? "" : "s"}.
        </span>
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          Catch up
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setDismissed(true)}>
          Dismiss
        </Button>
      </div>

      <CatchUpDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        initialTasks={data.tasks}
        projectNames={data.projectNames}
      />
    </>
  );
}
