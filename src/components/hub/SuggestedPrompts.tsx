import { Button } from "@/components/ui/button";
import { useHubChatStore } from "@/stores/useHubChatStore";
import type { BriefingJSON } from "@/types/briefing";

interface SuggestedPromptsProps {
  briefingData: BriefingJSON;
  hasMessages: boolean;
}

export function generateSuggestedPrompts(data: BriefingJSON): string[] {
  const prompts: string[] = [];
  const hasUrgent = data.projects.some(
    (p) => p.tags?.includes("overdue") || p.tags?.includes("approaching-deadline"),
  );
  const hasBlockers = data.projects.some((p) => (p.blockers?.length ?? 0) > 0);

  if (hasUrgent) prompts.push("What's most urgent today?");
  prompts.push("Reschedule my afternoon");
  if (hasBlockers) prompts.push("Help me unblock stalled projects");
  if (prompts.length < 3) prompts.push("What should I focus on first?");
  return prompts.slice(0, 3);
}

export function SuggestedPrompts({ briefingData, hasMessages }: SuggestedPromptsProps) {
  const setPendingInput = useHubChatStore((s) => s.setPendingInput);
  if (hasMessages) return null;
  const prompts = generateSuggestedPrompts(briefingData);
  return (
    <div className="flex flex-wrap gap-2 mt-4">
      {prompts.map((prompt) => (
        <Button
          key={prompt}
          variant="outline"
          size="sm"
          onClick={() => setPendingInput(prompt)}
        >
          {prompt}
        </Button>
      ))}
    </div>
  );
}
