import { RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { CarryoverItem } from "@/types/briefing";

interface CarryoverSectionProps {
  items: CarryoverItem[] | undefined;
}

export function CarryoverSection({ items }: CarryoverSectionProps) {
  if (!items || items.length === 0) return null;

  return (
    <Card className="p-4" role="region" aria-label="Carried over tasks from yesterday">
      <div className="flex items-center gap-1">
        <RotateCcw className="h-4 w-4 text-chart-4" />
        <span className="text-sm font-semibold text-chart-4">Carried Over</span>
      </div>
      <ul className="mt-2 space-y-1">
        {items.map((item) => (
          <li key={item.taskId ?? item.taskTitle} className="text-sm">
            {item.taskTitle} ({item.goalName})
          </li>
        ))}
      </ul>
    </Card>
  );
}
