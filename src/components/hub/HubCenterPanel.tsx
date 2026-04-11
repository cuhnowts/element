import { invoke } from "@tauri-apps/api/core";
import { ChevronUp } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useBriefingStream } from "@/hooks/useBriefingStream";
import { useStore } from "@/stores";
import { EMPTY_GOALS, useBriefingStore } from "@/stores/useBriefingStore";
import { ActionChipBar } from "./ActionChipBar";
import { BriefingGreeting } from "./BriefingGreeting";
import { BriefingProjectCard } from "./BriefingProjectCard";
import { BriefingSummaryCard } from "./BriefingSummaryCard";
import { CarryoverSection } from "./CarryoverSection";
import { CatchUpBanner } from "./CatchUpBanner";
import { DeadlineRiskBanner } from "./DeadlineRiskBanner";
import { GoalSummaryDashboard } from "./GoalSummaryDashboard";
import { HubChat } from "./HubChat";

export function HubCenterPanel() {
  // Wire up briefing event listeners
  useBriefingStream();

  // Individual selectors for stability (never destructure objects from Zustand)
  const briefingData = useBriefingStore((s) => s.briefingData);
  const briefingStatus = useBriefingStore((s) => s.briefingStatus);
  const briefingError = useBriefingStore((s) => s.briefingError);
  const contextSummary = useBriefingStore((s) => s.contextSummary);
  const requestBriefing = useBriefingStore((s) => s.requestBriefing);
  const setContextSummary = useBriefingStore((s) => s.setContextSummary);

  const selectProject = useStore((s) => s.selectProject);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Fetch contextual summary on mount (template-based, no LLM call)
  useEffect(() => {
    invoke<string>("generate_context_summary")
      .then((summary) => setContextSummary(summary))
      .catch(() => {
        // Context summary is non-critical; fail silently
      });
  }, [setContextSummary]);

  // Scroll listener for back-to-top button
  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;
    const handleScroll = () => {
      setShowBackToTop(scrollEl.scrollTop > 200);
    };
    scrollEl.addEventListener("scroll", handleScroll);
    return () => scrollEl.removeEventListener("scroll", handleScroll);
  }, []);

  const onRunBriefing = useCallback(async () => {
    requestBriefing();
    try {
      await invoke("build_context_manifest");
    } catch (err) {
      console.error("[Briefing] build_context_manifest failed:", err);
    }
    try {
      await invoke("generate_briefing");
    } catch (err) {
      console.error("[Briefing] generate_briefing failed:", err);
      useBriefingStore
        .getState()
        .failBriefing(
          String(err) ||
            "Briefing could not be generated. Check your AI provider settings and try again.",
        );
    }
  }, [requestBriefing]);

  const handleProjectNavigate = useCallback(
    (projectId: string) => {
      selectProject(projectId);
    },
    [selectProject],
  );

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isGenerating = briefingStatus === "loading" || briefingStatus === "streaming";

  return (
    <div className="flex h-full flex-col">
      {/* Catch-up banner -- appears when overdue/stale tasks exist (D-07) */}
      <CatchUpBanner />

      {/* Fixed greeting area */}
      <div className="shrink-0 px-6 pt-12">
        <BriefingGreeting summary={contextSummary} />
        <div className="mt-6">
          <ActionChipBar onRunBriefing={onRunBriefing} isGenerating={isGenerating} />
        </div>
      </div>

      {/* Scrollable area */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        {/* Briefing region */}
        {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria prop for custom component state */}
        <div aria-label="Daily briefing" aria-live="polite">
          {/* Loading skeleton */}
          {briefingStatus === "loading" && (
            <div className="flex flex-col gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <div className="p-4 space-y-3">
                    <div className="h-4 w-2/3 rounded bg-muted" />
                    <div className="h-3 w-full rounded bg-muted" />
                    <div className="h-3 w-4/5 rounded bg-muted" />
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Briefing cards */}
          {briefingData && (
            <div className="flex flex-col gap-6">
              {/* 1. Carried Over section (D-05) -- at the very top, before everything */}
              <CarryoverSection items={briefingData.carryover} />

              {/* 2. Goal Summary Dashboard (D-01, D-02) -- replaces BriefingSummaryCard as primary */}
              <GoalSummaryDashboard
                goals={briefingData.goals ?? EMPTY_GOALS}
                timeContext={briefingData.timeContext}
              />

              {/* 3. Deadline Risk Banner (D-07, D-08) -- conditional */}
              <DeadlineRiskBanner conflicts={briefingData.conflicts} />

              {/* 4. LLM Summary prose */}
              <BriefingSummaryCard summary={briefingData.summary} />

              {/* 5. Project cards with goals (D-03) -- sorted by priority, goals first */}
              {briefingData.projects
                .filter((p) => p.goalName)
                .map((project, i) => (
                  <BriefingProjectCard
                    key={project.projectId ?? `goal-${i}`}
                    project={project}
                    onNavigate={handleProjectNavigate}
                  />
                ))}

              {/* 6. Other Projects -- compact treatment for projects without goals (D-04) */}
              {briefingData.projects.some((p) => !p.goalName) && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                    Other Projects
                  </h3>
                  <ul className="space-y-1">
                    {briefingData.projects
                      .filter((p) => !p.goalName)
                      .map((project, i) => (
                        <li
                          key={project.projectId ?? `other-${i}`}
                          className="cursor-pointer text-sm text-muted-foreground hover:text-foreground"
                          onClick={() =>
                            project.projectId && handleProjectNavigate(project.projectId)
                          }
                        >
                          {project.name}
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Error state */}
          {briefingStatus === "error" && (
            <div className="rounded-lg border border-destructive bg-card px-3 py-2 text-sm text-destructive">
              {briefingError ||
                "Briefing could not be generated. Check your AI provider settings and try again."}
            </div>
          )}
        </div>

        {/* Chat below briefing */}
        <div className={briefingData ? "mt-6" : ""}>
          <HubChat />
        </div>
      </div>

      {/* Back-to-top button */}
      {showBackToTop && (
        <Button
          variant="secondary"
          size="icon"
          className="rounded-full fixed bottom-20 right-6"
          onClick={scrollToTop}
          aria-label="Back to top"
        >
          <ChevronUp className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
