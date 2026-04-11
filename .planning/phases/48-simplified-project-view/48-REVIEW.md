---
status: issues_found
files_reviewed: 9
findings:
  critical: 1
  warning: 4
  info: 3
  total: 8
---

# Phase 48 Code Review

## Files Reviewed

1. `src/components/center/FlatTaskList.tsx`
2. `src/components/center/GoalHeroCard.tsx`
3. `src/components/center/ProjectDetail.tsx`
4. `src/components/center/projectDetailUtils.ts`
5. `src/components/center/StatusIcon.tsx`
6. `src/components/center/TaskRow.tsx`
7. `src/components/center/__tests__/FlatTaskList.test.tsx`
8. `src/components/center/__tests__/GoalHeroCard.test.tsx`
9. `src/components/center/__tests__/projectDetailUtils.test.ts`

---

## Findings

### CRITICAL

#### C-01 — `ProjectDetail.tsx` line 150: Unsafe property access on potentially undefined `project`
**File:** `src/components/center/ProjectDetail.tsx`  
**Lines:** 150

```ts
}, [project?.id, project.description, project]); // eslint-disable-line react-hooks/exhaustive-deps
```

`project` is accessed without optional chaining on `.description`, but the early-return guard (`if (!project) return null;`) at line 184 is placed **after** this `useEffect`. React calls all hooks before any conditional return, so when `project` is `undefined` (no project selected), `project.description` will throw `TypeError: Cannot read properties of undefined`. The `project?.id` use in the same dependency array reveals the author was aware of potential undefinedness but missed the bare `.description` access.

**Fix:** Change to `project?.description` and move the early-return guard above all effects, or restructure so the effects are inside a child component that only renders when a project is selected.

---

### WARNINGS

#### W-01 — `ProjectDetail.tsx` line 142: Redundant `project` in dependency array causing extra re-runs
**File:** `src/components/center/ProjectDetail.tsx`  
**Lines:** 142

```ts
}, [project?.id, project?.planningTier, project?.directoryPath, project]);
```

`project` (the whole object) is in the same dependency array as its specific properties. Every time any property on `project` changes (e.g. `description`, `name`, `goal`), the planning watcher useEffect re-fires, calling `api.stopPlanningWatcher()` and then re-initializing the sync. This is a logic bug: the intent (per comments) is to react only to `id`, `planningTier`, and `directoryPath` changes. The bare `project` reference makes the array redundant and may cause unnecessary watcher restarts.

**Fix:** Remove the trailing `project` from the dependency array. The three specific fields already cover the intended dependencies.

#### W-02 — `GoalHeroCard.tsx` line 33: Incorrect `eslint-disable` comment suppresses legitimate warning
**File:** `src/components/center/GoalHeroCard.tsx`  
**Lines:** 31–33

```ts
useEffect(() => {
  setLocalGoal(goal);
}, [goal]); // eslint-disable-line react-hooks/exhaustive-deps
```

The dependency array `[goal]` is actually correct — it only needs `goal`. The `eslint-disable-line` suppression was presumably added because the original intent was `[projectId]` (to sync on project switch, not on every keystroke). With `[goal]` as written, the effect will fire on every render cycle where the `goal` prop changes, including while the user is typing if the parent re-renders. This is likely a latent UX bug: mid-edit keystrokes can reset `localGoal` if the parent re-renders and passes a stale `goal` down. The suppression comment hides this from lint review.

**Fix:** Change dependency to `[projectId]` and remove the suppression comment, aligning with the intent of the comment on line 31 ("when projectId changes").

#### W-03 — `ProjectDetail.tsx` lines 196–244: `handleTierSubmit` shadow-imports `api` unnecessarily
**File:** `src/components/center/ProjectDetail.tsx`  
**Lines:** 246–250

```ts
const apiUpdateProject = async (projectId: string, newName: string, newDesc: string) => {
  const { api } = await import("@/lib/tauri");
  await api.updateProject(projectId, newName, newDesc);
  ...
};
```

`api` is already statically imported at line 27. The dynamic `import("@/lib/tauri")` inside `apiUpdateProject` re-imports the same module at call time. While module caching means this won't cause a runtime error, it is misleading, adds unnecessary async overhead on every call, and suggests a copy-paste artifact. The shadowed `const { api }` also shadows the top-level import, which can confuse readers.

**Fix:** Remove the dynamic import and use the top-level `api` directly.

#### W-04 — `FlatTaskList.test.tsx` lines 141–147: Flawed high-priority dot assertion
**File:** `src/components/center/__tests__/FlatTaskList.test.tsx`  
**Lines:** 141–147

```ts
const dot = container.querySelector('[class*="bg-[oklch"]') || container.querySelector("...");
// High priority uses oklch color
const listItem = screen.getByRole("listitem");
const dots = listItem.querySelectorAll(".rounded-full");
expect(dots.length).toBeGreaterThan(0);
```

The test for "high" priority rendering falls back to checking for *any* `.rounded-full` element rather than confirming the correct `bg-[oklch(...)]` class. The `querySelector` attempts with escaped brackets are both broken (escaped brackets won't match Tailwind's utility class in the rendered HTML), and the fallback assertion is too loose — a `rounded-full` progress bar or other element could satisfy it. This makes the test pass vacuously for high-priority dots.

**Fix:** Use `getByRole("listitem")` and check for the exact class via `classList.contains` or use a `data-testid` on the dot element. Alternatively, assert against the element's computed `style` or snapshot the rendered output.

---

### INFO

#### I-01 — `StatusIcon.tsx`: `skipped` status falls through to `default` with no explicit case
**File:** `src/components/center/StatusIcon.tsx`

The `TaskStatus` type presumably includes `"skipped"` (referenced in `projectDetailUtils.ts` line 15 as `t.status !== "skipped"`). The `StatusIcon` switch has no `case "skipped":`, so skipped tasks render the same `Circle` icon as `pending`. This is not a crash risk, but it is a silent UI ambiguity — a skipped task looks identical to a pending task in `FlatTaskList`.

**Recommendation:** Add an explicit `case "skipped":` with a distinct icon (e.g., `SkipForward` or `MinusCircle`) or at minimum document the intentional fallthrough.

#### I-02 — `ProjectDetail.tsx` lines 387–388: `hasContent` uses `tasks.length` instead of project-scoped tasks
**File:** `src/components/center/ProjectDetail.tsx`  
**Lines:** 387–388

```ts
const hasContent = sortedPhases.length > 0 || tasks.length > 0;
```

`tasks` from the store contains all tasks across all projects. If the user has tasks in other projects but the current project has no phases or tasks, `hasContent` will be `true`, causing `handleChangePlan` to set `isChangingTier = true` (a more destructive dialog flow) incorrectly.

**Recommendation:** Scope to the current project: `tasks.filter(t => t.projectId === selectedProjectId).length > 0`.

#### I-03 — `GoalHeroCard.test.tsx`: `useStore` mock uses `Object.assign` but selector calls are not handled
**File:** `src/components/center/__tests__/GoalHeroCard.test.tsx`  
**Lines:** 19–22

```ts
vi.mock("@/stores", () => ({
  useStore: Object.assign(vi.fn(), {
    getState: () => ({ loadProjects: mockLoadProjects }),
  }),
}));
```

`useStore` as called in the component (`useStore((s) => s.selectedProjectId)` etc.) is a selector hook. The mock returns a bare `vi.fn()` which returns `undefined` for any selector call. In `GoalHeroCard`, `useStore` is only used via `useStore.getState()` in callbacks (not as a hook at render time), so this is safe for that specific component. However the pattern is fragile and would silently break if `useStore` is ever called as a hook inside `GoalHeroCard` in the future. A more robust mock would return a sensible default from the selector function.

---

## Summary

The single critical issue is a runtime crash risk: `project.description` accessed before the null guard on line 150 of `ProjectDetail.tsx`. All other findings are warnings or quality notes. No XSS, injection, or unsafe security patterns were found. Zustand selectors in `ProjectDetail.tsx` are selected individually (primitive values), so no unstable reference issues were detected.
