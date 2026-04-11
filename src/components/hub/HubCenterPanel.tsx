import { invoke } from "@tauri-apps/api/core";
import { ChevronUp } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useBriefingStream } from "@/hooks/useBriefingStream";
import { useStore } from "@/stores";
import { useBriefingStore } from "@/stores/useBriefingStore";
import { useHubChatStore } from "@/stores/useHubChatStore";
import { ActionChipBar } from "./ActionChipBar";
import { BriefingGreeting } from "./BriefingGreeting";
import { CatchUpBanner } from "./CatchUpBanner";
import { HubChat } from "./HubChat";
import { PinnedBriefingCard } from "./PinnedBriefingCard";
import { SuggestedPrompts } from "./SuggestedPrompts";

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
  const lastRefreshedAt = useBriefingStore((s) => s.lastRefreshedAt);
  const isCollapsed = useBriefingStore((s) => s.isCollapsed);

  const messages = useHubChatStore((s) => s.messages);

  const selectProject = useStore((s) => s.selectProject);

  const scrollRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef(0);
  const [showBackToTop, setShowBackToTop] = useState(false);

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

  // Fetch contextual summary on mount (template-based, no LLM call)
  useEffect(() => {
    invoke<string>("generate_context_summary")
      .then((summary) => setContextSummary(summary))
      .catch(() => {
        // Context summary is non-critical; fail silently
      });
  }, [setContextSummary]);

  // Auto-generate briefing on first visit of the day (D-02)
  useEffect(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const needsRefresh = !lastRefreshedAt || lastRefreshedAt < todayStart.getTime();
    const isIdle = briefingStatus === "idle" || briefingStatus === "complete";
    if (needsRefresh && isIdle) {
      onRunBriefing();
    }
  }, [lastRefreshedAt, briefingStatus, onRunBriefing]);

  // Auto-collapse briefing after first user message (UI spec auto-collapse rule)
  useEffect(() => {
    if (prevMessageCountRef.current === 0 && messages.length > 0 && !isCollapsed) {
      useBriefingStore.getState().toggleCollapse();
    }
    prevMessageCountRef.current = messages.length;
  }, [messages.length, isCollapsed]);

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
          {/* Loading skeleton -- only when loading and no data yet */}
          {briefingStatus === "loading" && !briefingData && (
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

          {/* Pinned briefing card */}
          {briefingData && (
            <PinnedBriefingCard
              briefingData={briefingData}
              onRunBriefing={onRunBriefing}
              isGenerating={isGenerating}
              onNavigate={handleProjectNavigate}
            />
          )}

          {/* Error state */}
          {briefingStatus === "error" && (
            <div className="rounded-lg border border-destructive bg-card px-3 py-2 text-sm text-destructive">
              {briefingError ||
                "Briefing could not be generated. Check your AI provider settings and try again."}
            </div>
          )}
        </div>

        {/* Suggested prompts */}
        {briefingData && (
          <SuggestedPrompts briefingData={briefingData} hasMessages={messages.length > 0} />
        )}

        {/* Chat below briefing */}
        <div className={briefingData ? "mt-4" : ""}>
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
