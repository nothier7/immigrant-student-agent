import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Chat from "./Chat";

const dreamAct = {
  id: "resource-1",
  name: "NYS DREAM Act",
  url: "https://www.hesc.ny.gov/applying-aid/nys-dream-act/",
  category: "financial-aid",
  authority: "HESC",
  why: "Apply for state financial aid.",
};

function response(answer: string, cards: unknown[]) {
  return Promise.resolve({
    json: async () => ({
      session_id: "session-1",
      answer_text: answer,
      cards,
    }),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("Chat resource workspace", () => {
  it("keeps cards outside messages and accumulates unique resources across turns", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => response("Start with the DREAM Act application.", [dreamAct]))
      .mockImplementationOnce(() =>
        response("Here is another scholarship option.", [
          { ...dreamAct, why: "Updated application guidance." },
          {
            id: "resource-2",
            name: "TheDream.US",
            url: "https://www.thedream.us/",
            category: "scholarship",
          },
        ])
      );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<Chat />);

    await user.click(screen.getByRole("button", { name: "In-state tuition?" }));
    await screen.findByText("Start with the DREAM Act application.");

    const transcript = screen.getByTestId("chat-transcript");
    const panel = screen.getByRole("complementary", { name: "Conversation resources" });
    expect(within(transcript).queryByText("NYS DREAM Act")).not.toBeInTheDocument();
    expect(within(panel).getAllByText("NYS DREAM Act")).toHaveLength(1);
    expect(screen.getByText("Want more tailored results?")).toBeInTheDocument();

    const composer = screen.getByPlaceholderText("Ask a follow-up…");
    await user.type(composer, "More scholarship options{enter}");
    await screen.findByText("Here is another scholarship option.");

    expect(within(panel).getAllByText("NYS DREAM Act")).toHaveLength(1);
    expect(within(panel).getByText("TheDream.US")).toBeInTheDocument();
    expect(within(panel).getByText("Updated application guidance.")).toBeInTheDocument();
    expect(within(transcript).queryByText("TheDream.US")).not.toBeInTheDocument();
  });

  it("preserves accumulated resources after a later request fails", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => response("Use this state aid resource.", [dreamAct]))
      .mockRejectedValueOnce(new Error("offline"));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<Chat />);

    await user.click(screen.getByRole("button", { name: "NYS Dream Act" }));
    const panel = await screen.findByRole("complementary", { name: "Conversation resources" });

    await user.type(screen.getByPlaceholderText("Ask a follow-up…"), "What else?{enter}");
    await screen.findByText("Couldn't reach the server. Please try again in a moment.");

    await waitFor(() => expect(within(panel).getByText("NYS DREAM Act")).toBeInTheDocument());
  });
});
