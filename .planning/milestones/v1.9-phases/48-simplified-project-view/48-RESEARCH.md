# Phase 48: Simplified Project View - Research

**Researched:** 2026-04-10
**Domain:** React UI restructuring, Zustand state derivation, shadcn/ui components
**Confidence:** HIGH

## Summary

Phase 48 restructures the `ProjectDetail` component to present a goal-first view. The current layout shows phases as the primary content; the new layout shows a flat task list from the "active phase" as the default, with phases hidden inside a "Technical Details" accordion. The `GoalHeroCard` gains a progress bar and deadline display (consuming data added by Phase 47).

This is a UI-only restructuring phase. No backend changes, no new API calls, no database migrations. All data (tasks, phases, progress, deadline) is already available from the store by the time Phase 47 is complete. The work is: (1) enhance GoalHeroCard, (2) build FlatTaskList + SimplifiedTaskRow, (3) restructure ProjectDetail layout, (4) implement active-phase auto-detection logic.

**Primary recommendation:** Extract active-phase detection and priority-sorted task derivation as pure functions (testable without rendering), then compose the UI from existing components with minimal new markup.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- D-01: Flat task list replaces Phases section. Each task row: checkbox + title + priority dot. No due date inline, no phase indicator.
- D-02: Task ordering: priority first, then creation order within active phase.
- D-03: Completed tasks visible with strikethrough + dimmed styling (not hidden, not separate section).
- D-04: Empty state: AI-driven primary ("No tasks yet -- use AI to break down your goal"), subtle "+ Add task manually" link.
- D-05: GoalHeroCard gains progress bar + deadline inside existing Card. Goal text + inline edit stays.
- D-06: Deadline as relative text with urgency coloring ("3 days left" / "Due tomorrow" / "Overdue by 2 days"). Three-tier pattern.
- D-07: Progress bar label: fraction format "4/12 tasks". No percentage.
- D-08: Full phase tree moves into "Technical Details" Accordion, collapsed by default.
- D-09: Reuse existing Accordion component pattern.
- D-10: All existing phase editing capabilities remain inside accordion -- no feature removal.
- D-11: Active phase = first phase by sort order with at least one incomplete task. Automatic.
- D-12: No phase indicator on task rows in flat list.
- D-13: Auto-advance when all tasks in active phase complete. No toast or ceremony.

### Claude's Discretion
- Sort order tie-breaking within flat task list (priority -> creation date; exact implementation)
- Transition animation between phase auto-advances (if any)
- Exact styling of priority dot (color scheme, size)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| VIEW-01 | User sees goal + progress + flat task list as default project view (not phases) | GoalHeroCard enhancement (progress bar, deadline, fraction label) + FlatTaskList component replacing Phases section + active phase auto-detection |
| VIEW-02 | User can expand "Technical Details" to see full phase/task tree | Existing Accordion wrapping existing PhaseRow/DnD/UnassignedBucket tree, collapsed by default |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.x | Component framework | Already in use |
| Zustand | 5.x | State management | Already in use, all store slices follow this pattern |
| shadcn/ui (base-ui) | current | UI primitives (Accordion, Card, Button) | Already in use throughout project |
| Tailwind CSS | 4.x | Styling | Already in use throughout project |
| lucide-react | current | Icons (Target, Bot, Plus, Circle, CheckCircle2) | Already in use |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @dnd-kit/core | current | Drag and drop (inside Technical Details only) | Existing phase tree -- no new DnD code needed |

No new dependencies required. This phase uses only what is already installed.

## Architecture Patterns

### ProjectDetail Restructured Layout
```
ProjectDetail.tsx
  1. Name Row (existing, unchanged)
  2. GoalHeroCard (enhanced with progress bar + deadline + fraction)
  3. WorkspaceButton (existing, unchanged)
  4. FlatTaskList (NEW -- replaces Phases section)
       OR AiPlanReview (when onboardingStep === "review")
  5. "Technical Details" Accordion (NEW wrapper around existing phase tree)
       - DndContext + SortableContext + PhaseRows + UnassignedBucket + Add Phase
  6. "Details" Accordion (existing, unchanged)
  7. TierSelectionDialog (existing, unchanged)
```

### Pattern 1: Active Phase Detection (pure function)
**What:** Derive the "active phase" from phases and tasks arrays
**When to use:** Every render of ProjectDetail
**Example:**
```typescript
// Pure function -- testable without rendering
const PRIORITY_ORDER: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function findActivePhase(
  phases: Phase[],
  tasks: Task[]
): Phase | null {
  const sorted = [...phases].sort((a, b) => a.sortOrder - b.sortOrder);
  return sorted.find((phase) => {
    const phaseTasks = tasks.filter((t) => t.phaseId === phase.id);
    return phaseTasks.some((t) => t.status !== "complete");
  }) ?? null;
}

export function sortTasksForFlatList(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const pDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (pDiff !== 0) return pDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}
```

### Pattern 2: Deadline Relative Text (pure function)
**What:** Convert a deadline date string to relative text with urgency tier
**When to use:** GoalHeroCard deadline display
**Example:**
```typescript
type UrgencyTier = "normal" | "due-soon" | "overdue";

export function deadlineDisplay(deadline: string | null): {
  text: string;
  urgency: UrgencyTier;
} | null {
  if (!deadline) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const due = new Date(deadline);
  due.setHours(0, 0, 0, 0);
  const diffDays = Math.round((due.getTime() - now.getTime()) / (86400000));

  if (diffDays < 0) {
    return { text: `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? "s" : ""}`, urgency: "overdue" };
  }
  if (diffDays === 0) return { text: "Due today", urgency: "due-soon" };
  if (diffDays === 1) return { text: "Due tomorrow", urgency: "due-soon" };
  if (diffDays <= 3) return { text: `${diffDays} days left`, urgency: "due-soon" };
  return { text: `${diffDays} days left`, urgency: "normal" };
}

const URGENCY_CLASSES: Record<UrgencyTier, string> = {
  normal: "text-muted-foreground",
  "due-soon": "text-amber-500",
  overdue: "text-destructive-foreground",
};
```

### Pattern 3: Component Extraction
**What:** New components extracted from ProjectDetail restructuring
**Components:**
- `FlatTaskList` -- receives sorted tasks, renders SimplifiedTaskRows + empty state
- `SimplifiedTaskRow` -- status icon + title + priority dot (no DnD, no phase menu)

### Anti-Patterns to Avoid
- **Duplicating PhaseRow/TaskRow logic in FlatTaskList:** The flat list reuses StatusIcon from TaskRow but does NOT reuse the full TaskRow (no drag handle, no phase move menu). Create a new SimplifiedTaskRow instead of trying to conditionally render TaskRow.
- **Deriving active phase inside JSX:** Extract to a pure function or useMemo call. Never compute inside the render body without memoization.
- **Creating new Zustand selectors that return new object refs:** Per project memory, never return new object/array refs from selectors. Use constants or useMemo.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Accordion expand/collapse | Custom div toggle | `Accordion` / `AccordionItem` / `AccordionTrigger` / `AccordionContent` from `@/components/ui/accordion` | Already in use for "Details" accordion, includes animation + accessibility |
| Status icon rendering | New icon mapping | `StatusIcon` from existing `TaskRow.tsx` | Already handles all 4 statuses with correct icons/colors. Export it or extract to shared location |
| Progress computation | New counter | Existing `computeProgress()` from `ProjectDetail.tsx` | Already exported and tested |
| Task filtering by phase | New filter | Existing `tasksForPhase()` from `ProjectDetail.tsx` | Already exported and tested |

## Common Pitfalls

### Pitfall 1: Phase 47 Dependency -- Missing Data Fields
**What goes wrong:** Phase 48 consumes `project.deadline` and the `skipped` task status, both added by Phase 47. If Phase 47 is incomplete, GoalHeroCard deadline display and progress computation will break.
**Why it happens:** Phase 48 depends on Phase 47's data model changes.
**How to avoid:** Null-check `project.deadline` (nullable field). For progress, exclude `skipped` status from totals if Phase 47 adds it, but gracefully handle its absence.
**Warning signs:** TypeScript errors on `project.deadline`, runtime crashes on missing field.

### Pitfall 2: Auto-Advance Causes Infinite Re-render
**What goes wrong:** When the last task in the active phase is completed, auto-advance changes the active phase, which changes the task list, which triggers a re-render, which re-computes active phase.
**Why it happens:** Derived state changes synchronously during render.
**How to avoid:** Use `useMemo` for active phase detection. The derivation is pure (phases + tasks -> active phase). React will stabilize after one re-render because the new active phase will have incomplete tasks.
**Warning signs:** Multiple rapid re-renders after completing a task.

### Pitfall 3: Empty Active Phase After All Phases Complete
**What goes wrong:** If all tasks in all phases are complete, `findActivePhase` returns `null`. The flat task list must handle this gracefully -- show empty state or show the last phase's tasks.
**Why it happens:** Edge case not covered by D-11 which only describes "at least one incomplete task."
**How to avoid:** When no active phase found, show a "All tasks complete" state or fall back to showing nothing with a pleasant empty state. The existing empty state (D-04) covers the "no tasks" case but not "all done."

### Pitfall 4: StatusIcon Not Exported from TaskRow
**What goes wrong:** SimplifiedTaskRow needs the same StatusIcon component, but it's currently a private function inside TaskRow.tsx.
**Why it happens:** StatusIcon was only needed by TaskRow when it was written.
**How to avoid:** Extract StatusIcon to a shared location (e.g., `src/components/shared/StatusIcon.tsx`) or export it from TaskRow.

### Pitfall 5: GoalHeroCard Props Change
**What goes wrong:** GoalHeroCard currently takes `{ projectId, goal }`. It needs `deadline`, `progress` (complete/total), and task data to display the new elements.
**Why it happens:** Phase 47 adds deadline to the Project type. Phase 48 adds progress bar and fraction label.
**How to avoid:** Pass progress data and deadline as props from ProjectDetail (which already has tasks and phases in scope). Don't reach into the store from GoalHeroCard for progress data.

## Code Examples

### GoalHeroCard Enhanced Props Interface
```typescript
interface GoalHeroCardProps {
  projectId: string;
  goal: string;
  deadline: string | null;   // ISO date string, from Phase 47
  progress: { complete: number; total: number };
}
```

### Priority Dot Component
```typescript
// Per UI-SPEC: 8px circle, color by priority, none for "low"
const PRIORITY_DOT_COLORS: Record<TaskPriority, string | null> = {
  urgent: "bg-destructive",
  high: "bg-[oklch(0.705_0.213_47.604)]",
  medium: "bg-amber-500",
  low: null,  // no dot
};

function PriorityDot({ priority }: { priority: TaskPriority }) {
  const color = PRIORITY_DOT_COLORS[priority];
  if (!color) return null;
  return <span className={`size-2 rounded-full ${color} flex-shrink-0`} />;
}
```

### SimplifiedTaskRow Layout
```typescript
function SimplifiedTaskRow({
  task,
  onToggle,
  onSelect,
}: {
  task: Task;
  onToggle: (taskId: string, status: TaskStatus) => void;
  onSelect: (taskId: string) => void;
}) {
  const isComplete = task.status === "complete";
  return (
    <div
      role="listitem"
      className="flex items-center gap-2 py-1 px-2 hover:bg-card rounded-md"
    >
      <button
        type="button"
        onClick={() => onToggle(task.id, task.status)}
        aria-label={`Mark ${task.title} as ${isComplete ? "incomplete" : "complete"}`}
      >
        <StatusIcon status={task.status} />
      </button>
      <button
        type="button"
        onClick={() => onSelect(task.id)}
        className={`flex-1 text-left text-sm truncate ${
          isComplete ? "line-through text-muted-foreground" : ""
        }`}
      >
        {task.title}
      </button>
      <PriorityDot priority={task.priority} />
    </div>
  );
}
```

### Technical Details Accordion Wrapper
```typescript
// Wraps existing phase tree -- all code moves here, nothing deleted
<Accordion>
  <AccordionItem>
    <AccordionTrigger className="text-sm font-medium">
      Technical Details
    </AccordionTrigger>
    <AccordionContent>
      {/* Existing DndContext + SortableContext + PhaseRows + UnassignedBucket + Add Phase */}
    </AccordionContent>
  </AccordionItem>
</Accordion>
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.0 + @testing-library/react |
| Config file | vitest.config.ts |
| Quick run command | `npx vitest run --reporter=verbose src/components/center/__tests__/ProjectDetail.test.tsx` |
| Full suite command | `npx vitest run` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| VIEW-01a | findActivePhase returns first phase with incomplete tasks | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "findActivePhase"` | Wave 0 |
| VIEW-01b | sortTasksForFlatList sorts by priority then creation order | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "sortTasksForFlatList"` | Wave 0 |
| VIEW-01c | deadlineDisplay returns correct relative text and urgency tier | unit | `npx vitest run src/components/center/__tests__/GoalHeroCard.test.tsx -t "deadlineDisplay"` | Wave 0 |
| VIEW-01d | GoalHeroCard renders progress fraction and deadline text | unit | `npx vitest run src/components/center/__tests__/GoalHeroCard.test.tsx -t "progress"` | Wave 0 |
| VIEW-01e | FlatTaskList renders active phase tasks in priority order | unit | `npx vitest run src/components/center/__tests__/FlatTaskList.test.tsx` | Wave 0 |
| VIEW-01f | SimplifiedTaskRow shows strikethrough for completed tasks | unit | `npx vitest run src/components/center/__tests__/FlatTaskList.test.tsx -t "strikethrough"` | Wave 0 |
| VIEW-01g | Auto-advance: findActivePhase skips fully-complete phases | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "auto-advance"` | Wave 0 |
| VIEW-02a | Technical Details accordion renders collapsed by default | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "Technical Details"` | Wave 0 |
| VIEW-02b | Expanding Technical Details shows PhaseRow components | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "Technical Details"` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx src/components/center/__tests__/GoalHeroCard.test.tsx src/components/center/__tests__/FlatTaskList.test.tsx`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/components/center/__tests__/FlatTaskList.test.tsx` -- new file for FlatTaskList + SimplifiedTaskRow tests
- [ ] Tests for `findActivePhase` and `sortTasksForFlatList` pure functions in ProjectDetail.test.tsx
- [ ] Tests for `deadlineDisplay` in GoalHeroCard.test.tsx
- [ ] Update existing ProjectDetail tests to account for layout restructuring (Phases section no longer default visible)

## Sources

### Primary (HIGH confidence)
- Direct code reading of all referenced source files (ProjectDetail.tsx, GoalHeroCard.tsx, PhaseRow.tsx, TaskRow.tsx, accordion.tsx, types.ts, phaseSlice.ts, taskSlice.ts)
- Phase 48 CONTEXT.md -- locked decisions D-01 through D-13
- Phase 48 UI-SPEC.md -- layout contract, component inventory, interaction contract
- Phase 47 CONTEXT.md -- upstream data model changes (deadline field, skipped status)
- Phase 47 UI-SPEC.md -- progress computation rules, urgency color definitions

### Secondary (MEDIUM confidence)
- Existing test files (ProjectDetail.test.tsx, GoalHeroCard.test.tsx) -- test patterns and mocking approach

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already in use, no new dependencies
- Architecture: HIGH -- restructuring existing components with well-understood patterns
- Pitfalls: HIGH -- derived from direct code analysis of component dependencies and data flow

**Research date:** 2026-04-10
**Valid until:** 2026-05-10 (stable -- no external library changes expected)
