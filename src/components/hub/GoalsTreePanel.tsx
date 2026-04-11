import { useEffect, useMemo, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { getDeadlineUrgency } from "@/lib/date-utils";
import { api } from "@/lib/tauri";
import type { Phase, Task } from "@/lib/types";
import { useStore } from "@/stores";
import { ChoresSection } from "./ChoresSection";
import { GoalsTreeNode } from "./GoalsTreeNode";

export function GoalsTreePanel() {
  const projects = useStore((s) => s.projects);
  const [phaseMap, setPhaseMap] = useState<Map<string, Phase[]>>(new Map());
  const [taskMap, setTaskMap] = useState<Map<string, Task[]>>(new Map());
  const [loading, setLoading] = useState(true);

  // Sort projects by deadline urgency (D-16): overdue first, no-deadline last
  const sortedProjects = useMemo(() => {
    const urgencyOrder: Record<string, number> = {
      overdue: 0,
      "due-soon": 1,
      normal: 2,
    };

    return [...projects].sort((a, b) => {
      // Projects without deadlines go to the bottom (D-16)
      if (!a.goalDeadline && !b.goalDeadline) return 0;
      if (!a.goalDeadline) return 1;
      if (!b.goalDeadline) return -1;

      const urgencyA = urgencyOrder[getDeadlineUrgency(a.goalDeadline)] ?? 3;
      const urgencyB = urgencyOrder[getDeadlineUrgency(b.goalDeadline)] ?? 3;

      if (urgencyA !== urgencyB) return urgencyA - urgencyB;

      // Within same urgency tier, sort by deadline date ascending (earliest first)
      return a.goalDeadline.localeCompare(b.goalDeadline);
    });
  }, [projects]);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const phaseEntries = await Promise.all(
          projects.map(async (p) => {
            const phases = await api.listPhases(p.id);
            return [p.id, phases] as const;
          }),
        );
        const taskEntries = await Promise.all(
          projects.map(async (p) => {
            const tasks = await api.listTasks(p.id);
            return [p.id, tasks] as const;
          }),
        );
        setPhaseMap(new Map(phaseEntries));
        setTaskMap(new Map(taskEntries));
      } catch {
        // Silently handle errors -- tree shows empty state
      } finally {
        setLoading(false);
      }
    };

    if (projects.length > 0) {
      fetchAll();
    } else {
      setPhaseMap(new Map());
      setTaskMap(new Map());
      setLoading(false);
    }
  }, [projects.length, projects.map]); // Use stable string, not projects array ref

  return (
    <ScrollArea className="h-full">
      <div className="p-4">
        <h2 className="text-base font-semibold leading-tight mb-3">Goals</h2>

        {loading ? (
          <div className="space-y-2">
            <div className="h-6 bg-secondary/50 rounded animate-pulse" />
            <div className="h-6 bg-secondary/50 rounded animate-pulse w-3/4" />
            <div className="h-6 bg-secondary/50 rounded animate-pulse w-1/2" />
          </div>
        ) : projects.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No projects yet. Create a project in the sidebar to get started.
          </p>
        ) : (
          <div role="tree" aria-label="Goals tree">
            {sortedProjects.map((project) => (
              <GoalsTreeNode
                key={project.id}
                project={project}
                phases={phaseMap.get(project.id) ?? []}
                tasks={taskMap.get(project.id) ?? []}
              />
            ))}
          </div>
        )}

        <Separator className="my-4" />
        <ChoresSection />
      </div>
    </ScrollArea>
  );
}
