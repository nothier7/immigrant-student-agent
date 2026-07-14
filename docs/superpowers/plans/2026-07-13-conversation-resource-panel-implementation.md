# Conversation Resource Panel Implementation Plan

**Design:** `docs/superpowers/specs/2026-07-13-conversation-resource-panel-design.md`

## Objective

Move homepage resource cards out of assistant messages and into one conversation-scoped collection that renders as a persistent desktop rail and an accessible mobile bottom sheet. Resources must accumulate across turns, deduplicate by resource ID with canonical-URL fallback, expose filters for types currently present, and reset with the chat lifecycle. Retire the duplicate legacy CCNY chat while preserving `/ccny` as a redirect.

## Implementation Constraints

- Preserve the current homepage chat request flow, residency clarification, and tailoring prompt.
- Keep the collection in local React state; do not add server-session or local-storage persistence.
- Preserve standalone resource directory, saved-resource, submission, school-hub, and admin resource-bank functionality.
- Use the existing Tailwind theme tokens and Lucide icon set.
- Use the native HTML dialog for the mobile sheet so focus containment, Escape handling, and modal semantics do not require another UI runtime dependency.
- Add focused frontend test infrastructure because the repository currently has no JavaScript test runner.

## Task 1: Add Frontend Test Infrastructure

**Files**

- Modify `package.json`
- Modify `package-lock.json`
- Create `vitest.config.ts`
- Create `src/test/setup.ts`

**Steps**

1. Add a `test` script that runs Vitest once and a `test:watch` script for local iteration.
2. Add development dependencies for Vitest, jsdom, React Testing Library, `@testing-library/jest-dom`, and `@testing-library/user-event`.
3. Configure Vitest for jsdom, the `@/` alias, test setup, and automatic cleanup.
4. Extend jest-dom matchers in `src/test/setup.ts`.
5. Run an empty test pass or a minimal smoke test to confirm configuration before adding feature tests.

**Verification**

```bash
npm test
```

## Task 2: Add Stable Resource IDs to the Chat Contract

**Files**

- Modify `src/app/backend/serving/synthesize.py`
- Modify `src/app/backend/server.py`
- Modify `src/app/api/ccny/route.ts`
- Create `src/app/backend/tests/test_synthesize_cards.py`

**Steps**

1. Write a backend unit test that builds a `Resource`, calls `to_card`, and expects the UUID string in `id` while preserving existing card fields.
2. Add `id: str` to `to_card` output.
3. Add `id` to `ResourceCardOut` so FastAPI validates and serializes it.
4. Add optional `id` to the proxy and browser card types for compatibility with transitional or fallback payloads.
5. Run the focused backend test, then the complete backend test suite.

**Verification**

```bash
cd src/app/backend
uv run pytest tests/test_synthesize_cards.py
uv run pytest
```

## Task 3: Build the Pure Conversation Resource Model

**Files**

- Create `src/app/components/chat/conversation-resources.ts`
- Create `src/app/components/chat/conversation-resources.test.ts`

**Data types**

- `ResourceCardPayload`: the optional/nullable API payload accepted by the client.
- `ConversationResource`: validated panel data with a stable internal key, canonical URL when available, normalized category key, and display metadata.
- `MergeResult`: the next ordered collection plus `addedCount`.

**Steps**

1. Write failing tests for URL canonicalization:
   - lowercase hostname;
   - default-port removal;
   - fragment removal;
   - tracking-parameter removal;
   - remaining-query sorting;
   - trailing-slash normalization.
2. Implement `canonicalizeResourceUrl` with the platform URL API.
3. Write failing tests for ID-first and URL-fallback identity, including a previously ID-backed resource matched by an ID-less payload with the same canonical URL.
4. Implement payload validation and identity indexing by both ID and canonical URL.
5. Write failing tests for merge semantics:
   - duplicate does not append;
   - first-seen order is stable;
   - later non-empty metadata refreshes the card;
   - tags union without duplicates;
   - verification never downgrades;
   - newest verification timestamp wins;
   - only genuine additions increment `addedCount`.
6. Implement merge behavior until tests pass.
7. Write and implement category normalization, human-readable labels, present-only counts, and filtered collection derivation.

**Verification**

```bash
npm test -- conversation-resources
```

## Task 4: Add the Conversation Resource Hook

**Files**

- Create `src/app/components/chat/useConversationResources.ts`
- Create `src/app/components/chat/useConversationResources.test.tsx`

**Steps**

1. Wrap the pure model in local React state.
2. Expose ordered resources, filtered resources, available filters, selected filter, total count, unread-new count, and latest addition announcement.
3. Expose `append`, `selectFilter`, `markRead`, and `reset` actions.
4. When `append` receives only duplicates, update metadata without incrementing unread-new state.
5. When genuine additions arrive, increment unread-new state and update a polite announcement token even if consecutive turns add the same number.
6. Ensure filter selection falls back to `all` if its category is unavailable.
7. Test accumulation, duplicate updates, unread behavior, mark-read, filtering, and reset through `renderHook`.

**Verification**

```bash
npm test -- useConversationResources
```

## Task 5: Build Shared Resource Presentation

**Files**

- Create `src/app/components/chat/ConversationResourceCard.tsx`
- Create `src/app/components/chat/ResourceFilters.tsx`
- Create `src/app/components/chat/ResourcePanel.tsx`
- Create `src/app/components/chat/ConversationResourceCard.test.tsx`
- Create `src/app/components/chat/ResourcePanel.test.tsx`

**Steps**

1. Build a shared card that renders name, type, authority or hostname, explanation, deadline, tags, and verification state when available.
2. Disable the external-link action for resources without a valid URL; otherwise open official links safely in a new tab.
3. Build a present-only filter bar with `All` first, counts, keyboard-operable buttons, and `aria-pressed` state.
4. Build the desktop complementary region with a labeled header, total count, filter bar, independent scroll container, empty-filter result messaging, and polite addition announcement.
5. Make the rail `lg`-only, sticky below the header, and bounded to the remaining viewport height.
6. Add tests for optional metadata, safe links, filters, counts, and selected state.

**Verification**

```bash
npm test -- ConversationResourceCard ResourcePanel
```

## Task 6: Build the Mobile Bottom Sheet

**Files**

- Create `src/app/components/chat/ResourceBottomSheet.tsx`
- Create `src/app/components/chat/ResourceBottomSheet.test.tsx`

**Steps**

1. Render an `lg:hidden` floating trigger only when resources exist.
2. Show total resources and unread-new count without opening automatically.
3. Implement the sheet with a native `<dialog>` and `showModal()`.
4. Style the dialog as a bottom sheet with backdrop, handle, heading, filter bar, and scrollable cards.
5. Connect visible Done/close controls, native Escape cancellation, and close events to React state.
6. Mark resources read on open and restore focus to the trigger on close.
7. Respect reduced-motion preferences and expose `aria-expanded`, `aria-controls`, and a labeled dialog title.
8. Test non-auto-open behavior, unread display, open/close, Escape cancellation, mark-read, and focus restoration.

**Verification**

```bash
npm test -- ResourceBottomSheet
```

## Task 7: Integrate the Resource Workspace into Homepage Chat

**Files**

- Modify `src/app/components/chat/Chat.tsx`
- Create `src/app/components/chat/Chat.test.tsx`

**Steps**

1. Move the API card type to the conversation-resource module or map the local API type into its payload shape.
2. Remove `cards` from transcript message rendering. Retain a boolean such as `hasResources` on the latest assistant message so the existing optional tailoring prompt still works without storing card arrays in messages.
3. Instantiate `useConversationResources` once in the homepage chat.
4. On successful answers, append text to the transcript and send returned cards to the resource hook separately.
5. Keep clarifying questions, closures, empty-card answers, and errors from clearing the collection.
6. Remove card-specific helpers and inline card markup from `Chat.tsx`.
7. When resources exist at `lg` width, render a `max-w-6xl` two-column layout with the transcript in the flexible first column and the rail in a fixed-width second column.
8. Before resources exist, preserve the centered `max-w-2xl` conversation layout.
9. Mirror the conditional grid in the fixed composer wrapper so the composer remains aligned with the chat column and never spans beneath the rail.
10. Mount the mobile trigger/sheet from the same resource state.
11. Test that cards never render inside assistant messages, overlapping responses accumulate uniquely, failures preserve prior resources, and the tailoring prompt still appears after a resource-bearing answer.

**Verification**

```bash
npm test -- Chat
```

## Task 8: Retire the Duplicate Legacy Chat

**Files**

- Delete `src/app/ccny/AgentChat.tsx`
- Replace `src/app/ccny/page.tsx`
- Modify `src/app/schools/[code]/page.tsx`
- Modify active `/ccny` defaults and links in:
  - `README.md`
  - `src/app/login/page.tsx`
  - `src/app/auth/callback/route.ts`
  - `src/app/try/route.ts`
  - `src/app/profile/setup/sections/OnboardingForm.tsx`
  - `src/app/actions/profile.ts`
  - `src/app/components/IntakeWizard.tsx`

**Steps**

1. Replace `/ccny` with a server redirect to `/`.
2. Delete the duplicate AgentChat component.
3. Remove the embedded legacy chat and Suspense import from school hubs; replace that section with a concise link to the homepage agent while leaving school resources intact.
4. Change active CCNY navigation and auth defaults to `/` so normal flows do not rely on the compatibility redirect.
5. Update README local-run examples to open `/`.
6. Search the repository for `AgentChat` and active `/ccny` links. Keep only the redirect route, API route name, authoritative external URLs, and documentation references that intentionally describe compatibility.

**Verification**

```bash
rg -n 'AgentChat|/ccny' src README.md
npm run build
```

## Task 9: Full Verification and Visual Review

**Static and automated checks**

```bash
npm test
npx tsc --noEmit
npx eslint src vitest.config.ts
npm run build
cd src/app/backend
uv run pytest
```

**Browser verification**

1. Start the web and API services with the normal project command and verify the homepage at a desktop viewport.
2. Ask two questions whose responses share at least one resource.
3. Confirm the rail appears only after resources arrive, the composer stays under the chat column, the shared resource appears once, metadata remains intact, and type filters show only present types.
4. Resize below `lg` and confirm the rail is absent, the floating trigger is visible, and the sheet does not auto-open.
5. Open the sheet, verify unread clearing, filter behavior, keyboard containment, Escape, focus restoration, scrolling, and reduced-motion behavior.
6. Simulate or trigger an API failure and confirm accumulated resources remain.
7. Visit `/ccny` and confirm it redirects to `/`.
8. Inspect browser console output and responsive screenshots for regressions.

## Final Review

1. Run `git diff --check`.
2. Review the complete diff for unrelated changes, duplicated resource logic, stale imports, and unintended route removal.
3. Confirm the implementation satisfies every acceptance criterion in the approved design spec.
4. Keep application code and tests unstaged until the user asks for publishing or staging.
