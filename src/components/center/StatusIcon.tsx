import { Ban, CheckCircle2, Circle, Clock } from "lucide-react";
import type { TaskStatus } from "@/lib/types";

export function StatusIcon({ status }: { status: TaskStatus }) {
  switch (status) {
    case "complete":
      return <CheckCircle2 className="size-3.5 text-primary" />;
    case "in-progress":
      return <Clock className="size-3.5 text-muted-foreground" />;
    case "blocked":
      return <Ban className="size-3.5 text-destructive" />;
    default:
      return <Circle className="size-3.5 text-muted-foreground" />;
  }
}
