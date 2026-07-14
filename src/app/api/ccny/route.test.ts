import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("POST /api/ccny fallback", () => {
  it("returns official resource cards when the backend is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const response = await POST(
      new NextRequest("http://localhost/api/ccny", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: "Help with scholarships", session_id: "test-session" }),
      })
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.session_id).toBe("test-session");
    expect(body.cards).toHaveLength(7);
    expect(new Set(body.cards.map((card: { id: string }) => card.id)).size).toBe(7);
    expect(body.cards).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "fallback:nys-dream-act", category: "financial-aid" }),
        expect.objectContaining({ id: "fallback:thedream-us", category: "scholarship" }),
      ])
    );
    expect(body.sources).toHaveLength(body.cards.length);
  });
});
