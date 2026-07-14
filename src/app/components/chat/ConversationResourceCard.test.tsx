import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ConversationResourceCard from "./ConversationResourceCard";
import { mergeConversationResources } from "./conversation-resources";

function resource(overrides: Record<string, unknown> = {}) {
  return mergeConversationResources([], [
    {
      id: "one",
      name: "NYS DREAM Act",
      url: "https://www.hesc.ny.gov/applying-aid/nys-dream-act/",
      category: "financial-aid",
      authority: "HESC",
      why: "Apply for state financial aid.",
      tags: ["financial-aid", "undocumented"],
      verified: true,
      verified_at: "2026-07-01T12:00:00Z",
      ...overrides,
    },
  ]).resources[0];
}

describe("ConversationResourceCard", () => {
  it("renders official links and optional metadata safely", () => {
    render(<ConversationResourceCard resource={resource()} />);

    const link = screen.getByRole("link", { name: /NYS DREAM Act/i });
    expect(link).toHaveAttribute("href", "https://www.hesc.ny.gov/applying-aid/nys-dream-act");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("Financial aid")).toBeInTheDocument();
    expect(screen.getByText(/Verified Jul 1, 2026/)).toBeInTheDocument();
  });

  it("renders an inert article when a resource has no valid URL", () => {
    render(<ConversationResourceCard resource={resource({ url: "invalid" })} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("article")).toBeInTheDocument();
  });
});
