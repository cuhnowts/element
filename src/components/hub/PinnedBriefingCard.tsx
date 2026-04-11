import { ChevronDown, ChevronUp, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useBriefingStore } from "@/stores/useBriefingStore";
import type { BriefingJSON } from "@/types/briefing";
import { BriefingProjectCard } from "./BriefingProjectCard";
import { BriefingSummaryCard } from "./BriefingSummaryCard";
import { CollapsedBriefingSummary } from "./CollapsedBriefingSummary";

interface PinnedBriefingCardProps {
  briefingData: BriefingJSON;
  onRunBriefing: () => void;
  isGenerating: boolean;
  onNavigate: (projectId: string) => void;
}

export function PinnedBriefingCard({
  briefingData,
  onRunBriefing,
  isGenerating,
  onNavigate,
}: PinnedBriefingCardProps) {
  const isCollapsed = useBriefingStore((s) => s.isCollapsed);
  const toggleCollapse = useBriefingStore((s) => s.toggleCollapse);

  return (
    <div className="sticky top-0 z-10 bg-background pb-2">
      <Collapsible open={!isCollapsed}>
        <Card className={isCollapsed ? undefined : "shadow-md"} aria-label="Daily briefing">
          <div className="flex items-center justify-between px-4 pt-2">
            {isCollapsed && <CollapsedBriefingSummary data={briefingData} />}
            {!isCollapsed && <div />}
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={onRunBriefing}
                disabled={isGenerating}
                aria-label="Refresh briefing"
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
              <CollapsibleTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleCollapse}
                    aria-label={isCollapsed ? "Expand briefing" : "Collapse briefing"}
                  />
                }
              >
                {isCollapsed ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronUp className="h-4 w-4" />
                )}
              </CollapsibleTrigger>
            </div>
          </div>

          <CollapsibleContent>
            <div className="flex flex-col gap-4 px-4 pb-4">
              <BriefingSummaryCard summary={briefingData.summary} />
              {briefingData.projects.map((project) => (
                <BriefingProjectCard
                  key={project.projectId ?? project.name}
                  project={project}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}
