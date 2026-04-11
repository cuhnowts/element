import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import type {
  BriefingGoal,
  BriefingJSON,
  BriefingStatus,
  CarryoverItem,
  DeadlineConflict,
} from "@/types/briefing";

// Module-level empty constants for selector stability (per project memory: never return new refs)
const EMPTY_BRIEFING: BriefingJSON | null = null;
const EMPTY_GOALS: BriefingGoal[] = [];
const EMPTY_CARRYOVER: CarryoverItem[] = [];
const EMPTY_CONFLICTS: DeadlineConflict[] = [];

export { EMPTY_GOALS, EMPTY_CARRYOVER, EMPTY_CONFLICTS };

interface BriefingState {
  briefingData: BriefingJSON | null; // replaces briefingContent: string
  briefingStatus: BriefingStatus;
  briefingError: string | null;
  contextSummary: string | null; // greeting summary from scoring engine
  lastRefreshedAt: number | null;

  isCollapsed: boolean;
  toggleCollapse: () => void;
  refreshBriefingData: () => Promise<void>;

  requestBriefing: () => void;
  setBriefingData: (data: BriefingJSON) => void; // replaces appendChunk
  completeBriefing: () => void;
  failBriefing: (error: string) => void;
  setContextSummary: (summary: string) => void;
}

export const useBriefingStore = create<BriefingState>()((set, get) => ({
  briefingData: EMPTY_BRIEFING,
  briefingStatus: "idle",
  briefingError: null,
  contextSummary: null,
  lastRefreshedAt: null,
  isCollapsed: false,

  toggleCollapse: () => set((s) => ({ isCollapsed: !s.isCollapsed })),

  refreshBriefingData: async () => {
    // Lightweight re-query from backend, NOT a full LLM re-briefing call (D-08)
    try {
      const raw = await invoke<string>("get_cached_briefing");
      const data: BriefingJSON = JSON.parse(raw);
      set({ briefingData: data });
    } catch {
      // Non-critical -- briefing may be slightly stale after mutation
    }
  },

  requestBriefing: () => {
    // Guard against concurrent requests (per Research Pitfall 3)
    const current = get().briefingStatus;
    if (current === "streaming" || current === "loading") return;
    set({
      briefingData: EMPTY_BRIEFING,
      briefingStatus: "loading",
      briefingError: null,
    });
  },

  setBriefingData: (data: BriefingJSON) => set({ briefingData: data, briefingStatus: "streaming" }),

  completeBriefing: () => set({ briefingStatus: "complete", lastRefreshedAt: Date.now() }),

  failBriefing: (error: string) => set({ briefingStatus: "error", briefingError: error }),

  setContextSummary: (summary: string) => set({ contextSummary: summary }),
}));
