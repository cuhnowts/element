import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBriefingStore } from "@/stores/useBriefingStore";
import { useHubChatStore } from "@/stores/useHubChatStore";

// Mock @tauri-apps/api/core
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

describe("useBriefingStore", () => {
  beforeEach(() => {
    // Reset store to initial state
    useBriefingStore.setState({
      briefingData: null,
      briefingStatus: "idle",
      briefingError: null,
      contextSummary: null,
      lastRefreshedAt: null,
      isCollapsed: false,
    });
    vi.clearAllMocks();
  });

  describe("isCollapsed", () => {
    it("initializes with isCollapsed = false", () => {
      const state = useBriefingStore.getState();
      expect(state.isCollapsed).toBe(false);
    });

    it("toggleCollapse flips isCollapsed from false to true", () => {
      useBriefingStore.getState().toggleCollapse();
      expect(useBriefingStore.getState().isCollapsed).toBe(true);
    });

    it("toggleCollapse flips isCollapsed back from true to false", () => {
      useBriefingStore.getState().toggleCollapse(); // false -> true
      useBriefingStore.getState().toggleCollapse(); // true -> false
      expect(useBriefingStore.getState().isCollapsed).toBe(false);
    });
  });

  describe("refreshBriefingData", () => {
    it("calls invoke('get_cached_briefing') and updates briefingData on success", async () => {
      const mockData = {
        summary: "2 projects need attention",
        projects: [
          { name: "Element", tags: ["overdue"], blockers: [], deadlines: [], wins: [] },
        ],
      };
      const { invoke } = await import("@tauri-apps/api/core");
      vi.mocked(invoke).mockResolvedValue(JSON.stringify(mockData));

      await useBriefingStore.getState().refreshBriefingData();

      expect(invoke).toHaveBeenCalledWith("get_cached_briefing");
      expect(useBriefingStore.getState().briefingData).toEqual(mockData);
    });

    it("does not throw or change state on invoke failure", async () => {
      const { invoke } = await import("@tauri-apps/api/core");
      vi.mocked(invoke).mockRejectedValue(new Error("not available"));

      // Set some existing briefing data
      useBriefingStore.setState({
        briefingData: { summary: "existing", projects: [] },
      });

      // Should not throw
      await useBriefingStore.getState().refreshBriefingData();

      // Data should remain unchanged
      expect(useBriefingStore.getState().briefingData).toEqual({
        summary: "existing",
        projects: [],
      });
    });
  });
});

describe("useHubChatStore pendingInput", () => {
  beforeEach(() => {
    useHubChatStore.getState().clearChat();
  });

  it("initializes with pendingInput = ''", () => {
    expect(useHubChatStore.getState().pendingInput).toBe("");
  });

  it("setPendingInput('hello') sets pendingInput to 'hello'", () => {
    useHubChatStore.getState().setPendingInput("hello");
    expect(useHubChatStore.getState().pendingInput).toBe("hello");
  });

  it("clearChat resets pendingInput to ''", () => {
    useHubChatStore.getState().setPendingInput("something");
    useHubChatStore.getState().clearChat();
    expect(useHubChatStore.getState().pendingInput).toBe("");
  });
});
