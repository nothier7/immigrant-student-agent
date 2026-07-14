import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useConversationResources } from "./useConversationResources";

const first = {
  id: "one",
  name: "NYS DREAM Act",
  url: "https://www.hesc.ny.gov/applying-aid/nys-dream-act/",
  category: "financial-aid",
};

const second = {
  id: "two",
  name: "TheDream.US",
  url: "https://www.thedream.us/",
  category: "scholarship",
};

describe("useConversationResources", () => {
  it("accumulates unique resources and tracks unread additions", () => {
    const { result } = renderHook(() => useConversationResources());

    act(() => result.current.append([first, second]));
    expect(result.current.totalCount).toBe(2);
    expect(result.current.unreadCount).toBe(2);
    expect(result.current.announcement).toBe("2 new resources added");

    act(() => result.current.append([{ ...first, why: "Updated details" }]));
    expect(result.current.totalCount).toBe(2);
    expect(result.current.unreadCount).toBe(2);
    expect(result.current.resources[0].why).toBe("Updated details");
  });

  it("filters present categories and falls back from unknown filters", () => {
    const { result } = renderHook(() => useConversationResources());
    act(() => result.current.append([first, second]));

    act(() => result.current.selectFilter("scholarship"));
    expect(result.current.filteredResources.map((resource) => resource.id)).toEqual(["two"]);

    act(() => result.current.selectFilter("legal"));
    expect(result.current.selectedFilter).toBe("all");
    expect(result.current.filteredResources).toHaveLength(2);
  });

  it("marks additions read and resets the complete collection state", () => {
    const { result } = renderHook(() => useConversationResources());
    act(() => result.current.append([first]));
    act(() => result.current.markRead());
    expect(result.current.unreadCount).toBe(0);

    act(() => result.current.selectFilter("financial-aid"));
    act(() => result.current.reset());
    expect(result.current.totalCount).toBe(0);
    expect(result.current.selectedFilter).toBe("all");
    expect(result.current.announcement).toBe("");
  });

  it("updates the announcement token for equal-sized additions", () => {
    const { result } = renderHook(() => useConversationResources());
    act(() => result.current.append([first]));
    const firstVersion = result.current.announcementVersion;
    act(() => result.current.append([second]));
    expect(result.current.announcement).toBe("1 new resource added");
    expect(result.current.announcementVersion).toBe(firstVersion + 1);
  });
});
