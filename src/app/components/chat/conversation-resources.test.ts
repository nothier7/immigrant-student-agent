import { describe, expect, it } from "vitest";

import {
  canonicalizeResourceUrl,
  deriveResourceFilters,
  filterConversationResources,
  mergeConversationResources,
  normalizeResourceCategory,
} from "./conversation-resources";

const dreamAct = {
  id: "resource-1",
  name: "NYS DREAM Act",
  url: "https://HESC.NY.GOV:443/applying-aid/nys-dream-act/?utm_source=chat&b=2&a=1#apply",
  category: "Financial Aid",
  authority: "HESC",
  tags: ["financial-aid", "undocumented"],
  verified: true,
  verified_at: "2026-07-01T12:00:00Z",
};

describe("canonicalizeResourceUrl", () => {
  it("normalizes hosts, paths, tracking parameters, query order, and fragments", () => {
    expect(canonicalizeResourceUrl(dreamAct.url)).toBe(
      "https://hesc.ny.gov/applying-aid/nys-dream-act?a=1&b=2"
    );
  });

  it("keeps an origin root slash and rejects unsafe protocols", () => {
    expect(canonicalizeResourceUrl("https://Example.com///")).toBe("https://example.com/");
    expect(canonicalizeResourceUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("mergeConversationResources", () => {
  it("adds new resources in response order", () => {
    const result = mergeConversationResources([], [
      dreamAct,
      {
        id: "resource-2",
        name: "CCNY Immigrant Student Center",
        url: "https://www.ccny.cuny.edu/immigrantstudentcenter",
        category: "advising",
      },
    ]);

    expect(result.addedCount).toBe(2);
    expect(result.resources.map((resource) => resource.name)).toEqual([
      "NYS DREAM Act",
      "CCNY Immigrant Student Center",
    ]);
  });

  it("deduplicates by id and refreshes metadata without changing order", () => {
    const first = mergeConversationResources([], [dreamAct]).resources;
    const result = mergeConversationResources(first, [
      {
        ...dreamAct,
        name: "New York State DREAM Act",
        why: "Apply for TAP and other state aid.",
        tags: ["undocumented", "tap"],
        verified: false,
        verified_at: "2026-06-01T12:00:00Z",
      },
    ]);

    expect(result.addedCount).toBe(0);
    expect(result.resources).toHaveLength(1);
    expect(result.resources[0]).toMatchObject({
      name: "New York State DREAM Act",
      why: "Apply for TAP and other state aid.",
      verified: true,
      verifiedAt: "2026-07-01T12:00:00Z",
    });
    expect(result.resources[0].tags).toEqual(["financial-aid", "undocumented", "tap"]);
  });

  it("does not erase a known category when a duplicate legacy card omits it", () => {
    const first = mergeConversationResources([], [dreamAct]).resources;
    const result = mergeConversationResources(first, [
      {
        id: dreamAct.id,
        name: dreamAct.name,
        url: dreamAct.url,
        why: "Updated guidance from a partial payload.",
      },
    ]);

    expect(result.resources[0]).toMatchObject({
      category: "financial-aid",
      categoryLabel: "Financial aid",
      why: "Updated guidance from a partial payload.",
    });
  });

  it("uses canonical URLs when an id is absent or arrives later", () => {
    const first = mergeConversationResources([], [{ ...dreamAct, id: null }]).resources;
    const result = mergeConversationResources(first, [
      {
        ...dreamAct,
        url: "https://hesc.ny.gov/applying-aid/nys-dream-act?b=2&a=1",
      },
    ]);

    expect(result.addedCount).toBe(0);
    expect(result.resources).toHaveLength(1);
    expect(result.resources[0].id).toBe("resource-1");
    expect(result.resources[0].key).toMatch(/^url:/);
  });

  it("skips cards that have no safe identity", () => {
    const result = mergeConversationResources([], [
      { name: "Unknown", url: "not a URL", category: "resource" },
      { name: "Missing URL", category: "resource" },
    ]);
    expect(result).toEqual({ resources: [], addedCount: 0 });
  });
});

describe("resource filters", () => {
  it("normalizes simple aliases and exposes only present categories", () => {
    expect(normalizeResourceCategory(" Scholarships ")).toBe("scholarship");
    const resources = mergeConversationResources([], [
      dreamAct,
      {
        id: "resource-2",
        name: "TheDream.US",
        url: "https://www.thedream.us/",
        category: "Scholarships",
      },
      {
        id: "resource-3",
        name: "MALDEF Guide",
        url: "https://www.maldef.org/resources/scholarship-resource-guide/",
        category: "scholarship",
      },
    ]).resources;

    expect(deriveResourceFilters(resources)).toEqual([
      { key: "all", label: "All", count: 3 },
      { key: "financial-aid", label: "Financial aid", count: 1 },
      { key: "scholarship", label: "Scholarships", count: 2 },
    ]);
    expect(filterConversationResources(resources, "scholarship")).toHaveLength(2);
  });
});
