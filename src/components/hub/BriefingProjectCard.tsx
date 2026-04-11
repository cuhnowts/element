import { AlertTriangle, Clock, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { BriefingProject, BriefingTag } from "@/types/briefing";
import { BriefingCardSection } from "./BriefingCardSection";
import { BriefingChips } from "./BriefingChips";

const TAG_VARIANTS: Record<
  BriefingTag,
  { variant: "destructive" | "secondary" | "outline"; className?: string }
> = {
  overdue: { variant: "destructive" },
  "approaching-deadline": { variant: "outline", className: "text-chart-4" },
  blocked: { variant: "destructive" },
  "on-track": { variant: "secondary" },
  "recently-completed": { variant: "secondary", className: "text-chart-2" },
};

interface BriefingProjectCardProps {
  project: BriefingProject;
  onNavigate: (projectId: string) => void;
  isExpanded?: boolean;
}

export function BriefingProjectCard({ project, onNavigate, isExpanded }: BriefingProjectCardProps) {
  return (
    <Card className="hover:bg-muted/50 transition-colors" aria-label={`${project.name} briefing`}>
      <CardHeader
        className="cursor-pointer"
        onClick={() => project.projectId && onNavigate(project.projectId)}
      >
        <div className="flex items-center justify-between">
          <CardTitle>{project.name}</CardTitle>
          <div className="flex gap-1">
            {project.tags.map((tag) => {
              const style = TAG_VARIANTS[tag] ?? { variant: "outline" as const };
              return (
                <Badge key={tag} variant={style.variant} className={style.className}>
                  {tag.replace(/-/g, " ")}
                </Badge>
              );
            })}
          </div>
        </div>
        {project.goalName && (
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-muted-foreground">{project.goalName}</span>
            {project.goalProgressPercent !== undefined && (
              <div className="w-20">
                <Progress
                  value={project.goalProgressPercent}
                  aria-label={`${project.goalName} progress`}
                />
              </div>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent>
        {project.blockers?.length > 0 && (
          <BriefingCardSection
            title="Blockers"
            icon={AlertTriangle}
            items={project.blockers}
            defaultOpen
          />
        )}
        {project.deadlines?.length > 0 && (
          <BriefingCardSection
            title="Deadlines"
            icon={Clock}
            items={project.deadlines}
            defaultOpen
          />
        )}
        {project.wins?.length > 0 && (
          <BriefingCardSection title="Wins" icon={Trophy} items={project.wins} />
        )}
      </CardContent>
      {isExpanded !== false && (
        <div className="px-6 pb-4">
          <BriefingChips project={project} />
        </div>
      )}
    </Card>
  );
}
