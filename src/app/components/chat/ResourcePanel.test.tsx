import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ResourcePanel from "./ResourcePanel";
import { deriveResourceFilters, mergeConversationResources } from "./conversation-resources";
import type { ConversationResourceStore } from "./useConversationResources";

function makeStore(): ConversationResourceStore {
  const resources = mergeConversationResources([], [
    {
      id: "one",
      name: "NYS DREAM Act",
      url: "https://www.hesc.ny.gov/applying-aid/nys-dream-act/",
      category: "financial-aid",
    },
    {
      id: "two",
      name: "TheDream.US",
      url: "https://www.thedream.us/",
      category: "scholarship",
    },
  ]).resources;

  return {
    resources,
    filteredResources: resources,
    filters: deriveResourceFilters(resources),
    selectedFilter: "all",
    unreadCount: 2,
    announcement: "2 new resources added",
    announcementVersion: 1,
    totalCount: 2,
    append: vi.fn(),
    selectFilter: vi.fn(),
    markRead: vi.fn(),
    reset: vi.fn(),
  };
}

describe("ResourcePanel", () => {
  it("renders one ordered collection with present-only filter counts", () => {
    const store = makeStore();
    render(<ResourcePanel store={store} />);

    const panel = screen.getByRole("complementary", { name: "Conversation resources" });
    expect(screen.getByTestId("resource-panel-header").className).not.toContain("radial-gradient");
    expect(within(panel).getByText("NYS DREAM Act")).toBeInTheDocument();
    expect(within(panel).getByText("TheDream.US")).toBeInTheDocument();

    fireEvent.click(within(panel).getByRole("button", { name: "Scholarships (1)" }));
    expect(store.selectFilter).toHaveBeenCalledWith("scholarship");
  });
});
