import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DeadlineConflict } from "@/types/briefing";
import { DeadlineRiskBanner } from "../DeadlineRiskBanner";

describe("DeadlineRiskBanner", () => {
  const conflicts: DeadlineConflict[] = [
    { goalName: "Ship v2.0", hoursNeeded: 6, hoursAvailable: 2 },
    { goalName: "Launch campaign", hoursNeeded: 4, hoursAvailable: 2 },
  ];

  it("renders nothing when conflicts is empty", () => {
    const { container } = render(<DeadlineRiskBanner conflicts={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when conflicts is undefined", () => {
    const { container } = render(<DeadlineRiskBanner conflicts={undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders 'Deadline Risk' heading", () => {
    render(<DeadlineRiskBanner conflicts={conflicts} />);
    expect(screen.getByText("Deadline Risk")).toBeInTheDocument();
  });

  it("renders conflict details with hours", () => {
    render(<DeadlineRiskBanner conflicts={conflicts} />);
    expect(screen.getByText(/Ship v2\.0 needs ~6hrs but only 2hrs available today/)).toBeInTheDocument();
    expect(screen.getByText(/Launch campaign needs ~4hrs but only 2hrs available today/)).toBeInTheDocument();
  });

  it("has role='alert' for accessibility", () => {
    render(<DeadlineRiskBanner conflicts={conflicts} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
