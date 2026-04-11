import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { CarryoverItem } from "@/types/briefing";
import { CarryoverSection } from "../CarryoverSection";

describe("CarryoverSection", () => {
  const items: CarryoverItem[] = [
    { taskTitle: "Write API docs", goalName: "Ship v2.0", taskId: "t1" },
    { taskTitle: "Fix login bug", goalName: "Stability", taskId: "t2" },
  ];

  it("renders nothing when items is empty array", () => {
    const { container } = render(<CarryoverSection items={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when items is undefined", () => {
    const { container } = render(<CarryoverSection items={undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders 'Carried Over' heading", () => {
    render(<CarryoverSection items={items} />);
    expect(screen.getByText("Carried Over")).toBeInTheDocument();
  });

  it("renders each item as task title with goal name", () => {
    render(<CarryoverSection items={items} />);
    expect(screen.getByText(/Write API docs/)).toBeInTheDocument();
    expect(screen.getByText(/Ship v2\.0/)).toBeInTheDocument();
    expect(screen.getByText(/Fix login bug/)).toBeInTheDocument();
    expect(screen.getByText(/Stability/)).toBeInTheDocument();
  });

  it("has correct accessibility role and label", () => {
    render(<CarryoverSection items={items} />);
    const region = screen.getByRole("region", { name: /carried over tasks from yesterday/i });
    expect(region).toBeInTheDocument();
  });
});
