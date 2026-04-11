import { describe, it, expect, vi, afterEach } from "vitest";
import { isDeadlineDueSoon, getDeadlineUrgency } from "../date-utils";

describe("isDeadlineDueSoon", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns true when deadline is today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-11T12:00:00Z"));
    expect(isDeadlineDueSoon("2026-04-11")).toBe(true);
  });

  it("returns true when deadline is within 3 days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-11T12:00:00Z"));
    expect(isDeadlineDueSoon("2026-04-14")).toBe(true); // 3 days
    expect(isDeadlineDueSoon("2026-04-13")).toBe(true); // 2 days
    expect(isDeadlineDueSoon("2026-04-12")).toBe(true); // 1 day
  });

  it("returns false when deadline is 4+ days away", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-11T12:00:00Z"));
    expect(isDeadlineDueSoon("2026-04-15")).toBe(false); // 4 days
    expect(isDeadlineDueSoon("2026-04-20")).toBe(false); // 9 days
  });

  it("returns false when deadline is in the past (overdue)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-11T12:00:00Z"));
    expect(isDeadlineDueSoon("2026-04-10")).toBe(false);
    expect(isDeadlineDueSoon("2026-04-01")).toBe(false);
  });
});

describe("getDeadlineUrgency", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns 'overdue' when deadline is past", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-11T12:00:00Z"));
    expect(getDeadlineUrgency("2026-04-10")).toBe("overdue");
  });

  it("returns 'due-soon' when deadline is within 3 days (D-02)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-11T12:00:00Z"));
    expect(getDeadlineUrgency("2026-04-11")).toBe("due-soon");
    expect(getDeadlineUrgency("2026-04-14")).toBe("due-soon");
  });

  it("returns 'normal' when deadline is 4+ days away", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-11T12:00:00Z"));
    expect(getDeadlineUrgency("2026-04-15")).toBe("normal");
  });
});
