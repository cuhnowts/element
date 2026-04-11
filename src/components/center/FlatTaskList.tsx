import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Task, TaskPriority, TaskStatus } from "@/lib/types";
import { StatusIcon } from "./StatusIcon";
import { sortTasksForFlatList } from "./projectDetailUtils";

const PRIORITY_DOT_COLORS: Record<TaskPriority, string | null> = {
  urgent: "bg-destructive",
  high: "bg-[oklch(0.705_0.213_47.604)]",
  medium: "bg-amber-500",
  low: null,
};

function PriorityDot({ priority }: { priority: TaskPriority }) {
  const color = PRIORITY_DOT_COLORS[priority];
  if (!color) return null;
  return <span className={`size-2 rounded-full ${color} flex-shrink-0`} />;
}

function SimplifiedTaskRow({
  task,
  onToggle,
  onSelect,
}: {
  task: Task;
  onToggle: (taskId: string, status: TaskStatus) => void;
  onSelect: (taskId: string) => void;
}) {
  const isComplete = task.status === "complete";
  return (
    <div role="listitem" className="flex items-center gap-2 py-1 px-2 hover:bg-card rounded-md">
      <button
        type="button"
        onClick={() => onToggle(task.id, task.status)}
        aria-label={`Mark ${task.title} as ${isComplete ? "incomplete" : "complete"}`}
      >
        <StatusIcon status={task.status} />
      </button>
      <button
        type="button"
        onClick={() => onSelect(task.id)}
        className={`flex-1 text-left text-sm truncate ${
          isComplete ? "line-through text-muted-foreground" : ""
        }`}
      >
        {task.title}
      </button>
      <PriorityDot priority={task.priority} />
    </div>
  );
}

interface FlatTaskListProps {
  tasks: Task[];
  onToggle: (taskId: string, status: TaskStatus) => void;
  onSelect: (taskId: string) => void;
  onAiBreakdown: () => void;
  onAddManual: () => void;
}

export function FlatTaskList({
  tasks,
  onToggle,
  onSelect,
  onAiBreakdown,
  onAddManual,
}: FlatTaskListProps) {
  const sorted = sortTasksForFlatList(tasks);

  if (sorted.length === 0) {
    return (
      <div className="bg-card rounded-lg p-8 text-center max-w-md mx-auto mt-12">
        <Bot className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-base font-semibold mb-2">No tasks yet</h3>
        <p className="text-sm text-muted-foreground mb-6">
          Use AI to break down your goal into tasks, or add them manually.
        </p>
        <Button onClick={onAiBreakdown} className="mb-2">
          Break down goal
        </Button>
        <br />
        <button
          type="button"
          className="text-sm text-muted-foreground hover:underline"
          onClick={onAddManual}
        >
          + Add task manually
        </button>
      </div>
    );
  }

  return (
    <div role="list">
      {sorted.map((task) => (
        <SimplifiedTaskRow
          key={task.id}
          task={task}
          onToggle={onToggle}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
