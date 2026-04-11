import type { BriefingJSON } from "@/types/briefing";

interface CollapsedBriefingSummaryProps {
  data: BriefingJSON;
}

export function getCollapsedSummary(data: BriefingJSON): string {
  const projectCount = data.projects.length;
  if (projectCount === 0) return "No active projects";
  const urgent = data.projects.filter(
    (p) =>
      p.tags.includes("overdue") ||
      p.tags.includes("approaching-deadline") ||
      p.tags.includes("blocked"),
  ).length;
  return urgent > 0
    ? `${projectCount} project${projectCount !== 1 ? "s" : ""}, ${urgent} need${urgent === 1 ? "s" : ""} attention`
    : `${projectCount} project${projectCount !== 1 ? "s" : ""} on track`;
}

export function CollapsedBriefingSummary({ data }: CollapsedBriefingSummaryProps) {
  const summary = getCollapsedSummary(data);
  return <p className="text-sm text-muted-foreground">{summary}</p>;
}
