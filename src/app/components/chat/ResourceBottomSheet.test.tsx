import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ResourceBottomSheet from "./ResourceBottomSheet";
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
  ]).resources;
  return {
    resources,
    filteredResources: resources,
    filters: deriveResourceFilters(resources),
    selectedFilter: "all",
    unreadCount: 1,
    announcement: "1 new resource added",
    announcementVersion: 1,
    totalCount: 1,
    append: vi.fn(),
    selectFilter: vi.fn(),
    markRead: vi.fn(),
    reset: vi.fn(),
  };
}

describe("ResourceBottomSheet", () => {
  it("stays closed until requested, marks resources read, and restores trigger focus", async () => {
    const user = userEvent.setup();
    const store = makeStore();
    render(<ResourceBottomSheet store={store} />);

    const trigger = screen.getByRole("button", { name: /Resources · 1/ });
    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).not.toHaveAttribute("open");

    await user.click(trigger);
    expect(dialog).toHaveAttribute("open");
    expect(store.markRead).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Close resources" }));
    await waitFor(() => expect(dialog).not.toHaveAttribute("open"));
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes when the native dialog emits cancel", async () => {
    const user = userEvent.setup();
    const store = makeStore();
    render(<ResourceBottomSheet store={store} />);
    await user.click(screen.getByRole("button", { name: /Resources · 1/ }));

    const dialog = screen.getByRole("dialog");
    fireEvent(dialog, new Event("cancel", { bubbles: true, cancelable: true }));
    await waitFor(() => expect(dialog).not.toHaveAttribute("open"));
  });
});
