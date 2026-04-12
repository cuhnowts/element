import { Button } from "@/components/ui/button";
import { useHubChatStore } from "@/stores/useHubChatStore";
import type { BriefingProject } from "@/types/briefing";

interface BriefingChipsProps {
  project: BriefingProject;
}

function generateChips(project: BriefingProject): { label: string; prompt: string }[] {
  const chips: { label: string; prompt: string }[] = [];
  const hasUrgent = project.tags?.includes("overdue") || project.tags?.includes("blocked");
  if (hasUrgent) {
    chips.push({ label: "What should I do?", prompt: `What should I do about ${project.name}?` });
  }
  chips.push({ label: "Focus on this", prompt: `I want to focus on ${project.name} today` });
  chips.push({ label: "Defer to tomorrow", prompt: `Defer ${project.name} tasks to tomorrow` });
  if (!hasUrgent) {
    chips.push({ label: "Tell me more", prompt: `Tell me more about ${project.name}` });
  }
  return chips;
}

export function BriefingChips({ project }: BriefingChipsProps) {
  const setPendingInput = useHubChatStore((s) => s.setPendingInput);
  const chips = generateChips(project);
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {chips.map((chip) => (
        <Button
          key={chip.label}
          variant="outline"
          size="sm"
          onClick={() => setPendingInput(chip.prompt)}
        >
          {chip.label}
        </Button>
      ))}
    </div>
  );
}
