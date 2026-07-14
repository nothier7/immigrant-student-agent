# Conversation Resource Panel Design

**Status:** Approved in design review on 2026-07-13

## Summary

The homepage chat currently renders resource cards inside individual assistant messages. This makes resources difficult to revisit, repeats the same resource across turns, and mixes the conversational answer with the student's working resource list.

The homepage will instead own a conversation-scoped resource collection. Assistant messages will contain answer text only. Resources returned by every answer will accumulate in a separate responsive workspace: a persistent right rail on desktop and a user-opened bottom sheet on mobile. The collection will deduplicate resources, expose filters for the resource types currently present, and reset with the visible chat.

The older `/ccny` chat is no longer an active product surface. Its duplicate chat implementation will be removed, while `/ccny` will redirect to `/` to preserve existing bookmarks and external links.

## Goals

- Keep resource cards outside assistant-message bubbles.
- Accumulate resources across the active conversation.
- Display each logical resource only once, even if multiple answers cite it.
- Keep later, more complete metadata when a duplicate is returned.
- Provide resource-type filters derived from the types currently present.
- Keep chat and resources visible together on desktop.
- Provide an accessible mobile resource bottom sheet without forcing it open.
- Clear resources, filters, and panel state whenever the visible chat lifecycle resets.
- Remove the unused legacy chat implementation without affecting the resource directory or admin resource-bank tools.

## Non-goals

- Persisting the transcript or resource collection across page reloads.
- Synchronizing conversation resources across devices or accounts.
- Moving resource accumulation into backend session state.
- Replacing the standalone resource directory, saved-resource features, or admin resource operations.
- Redesigning the answer-generation or resource-retrieval pipeline.

## Approved Experience

### Desktop

Before any answer returns resources, the chat retains its current centered empty and conversation states. After the first resource arrives, the conversation layout expands into two columns:

- The chat remains the primary, wider column.
- A persistent resource rail appears on the right.
- At the `lg` breakpoint and above, the rail is sticky beneath the site header, bounded to the remaining viewport height, and independently scrollable.
- The floating composer stays aligned to the chat column rather than spanning beneath the rail.
- New resources append without shifting focus or inserting cards into the transcript.
- A brief status such as `2 new resources added` announces genuine additions.

The panel does not disappear when a later response contains no cards.

### Mobile

Below the `lg` breakpoint, the conversation stays full-width. Once resources exist, a floating `Resources · N` control opens a bottom sheet containing the same collection as the desktop rail.

- New resources update the total and an unread-new indicator.
- The sheet does not open automatically when new resources arrive.
- Opening the sheet clears the unread-new indicator.
- Closing the sheet returns focus to the trigger and leaves the user at the same place in the conversation.

### Filtering

`All` is always the first and default filter. Other filter chips are created only for normalized resource types currently present in the collection. Each chip includes its result count. Empty filter types are never shown. If the selected type is no longer available after a reset or future collection update, selection falls back to `All`.

Filtering changes only the displayed subset. It never removes resources from the conversation collection.

## Architecture

### Chat shell

The homepage `Chat` component remains responsible for the transcript, request lifecycle, composer, session ID, residency questions, and shared state lifecycle. It will stop storing cards on individual messages. When an answer arrives, it will append the answer text to the transcript and pass the response cards to the conversation resource store as a separate operation.

### Conversation resource store

A focused client hook, provisionally `useConversationResources`, will own:

- the ordered unique-resource collection;
- identity normalization and duplicate merging;
- current filter selection;
- derived types and counts;
- unread-new count for mobile;
- append, mark-read, filter, and reset actions.

The store is local React state and therefore follows the visible chat lifecycle. It is not stored in `localStorage` and is not added to the backend session. If transcript persistence is introduced later, resources should be persisted as part of that same conversation model rather than as independent state.

### Responsive presentation

The same resource collection will feed two responsive presentation components:

- `ResourcePanel` for the desktop right rail;
- `ResourceBottomSheet` for mobile;
- a shared `ConversationResourceCard` for individual items.

Both responsive presentation shells will consume the same store. CSS breakpoints will hide the inactive shell with `display: none`, keeping it out of the accessibility tree. The mobile dialog content mounts only while its bottom sheet is open. This avoids server-rendering and hydration differences while ensuring that switching orientation cannot create divergent collections.

### API resource identity

The canonical resource-bank UUID will be added to the chat card payload as `id`:

- backend `to_card` includes `id` as a string;
- `ResourceCardOut` exposes the field;
- the Next.js proxy and client card types preserve it.

This is a backwards-compatible response addition. The client will still tolerate cards without IDs so fallback or transitional responses do not break the panel.

## Resource Identity and Merge Rules

### Identity priority

Each incoming card receives a deduplication key using this order:

1. A non-empty backend resource ID.
2. A canonicalized URL.
3. If neither is valid, the card is skipped because it cannot be identified safely.

URL canonicalization will:

- parse the URL with the platform URL API;
- lowercase the hostname;
- remove the fragment;
- remove common tracking parameters such as `utm_*`, `fbclid`, and `gclid`;
- sort remaining query parameters;
- normalize default ports;
- remove a trailing slash except for the origin root.

The first matching identifier wins. URL fallback also protects against a transitional response omitting an ID for a resource that was previously seen with one.

### Duplicate merging

When an incoming card matches an existing resource:

- no new card is created;
- the first-seen position remains unchanged;
- non-empty incoming display metadata replaces missing or older values;
- tags are unioned and deduplicated;
- `verified: true` is never downgraded by a later `false` value;
- the newest valid `verified_at` value wins;
- the update does not increment the unread-new count.

When a resource is genuinely new, it appends in response order and increments the per-response new count and mobile unread-new count.

## Resource Types

Filtering uses the resource card's canonical `category` field. The UI normalizes casing, separators, and simple singular/plural variations for comparison, then displays a human-readable label. Distinct backend categories remain distinct unless an explicit alias is defined; the client will not guess that unrelated categories are equivalent.

The resource's tags remain metadata shown on cards and can support future multi-facet filtering, but they are not part of the first version's primary type filter.

## Data and Interaction Flow

1. The user sends a message.
2. The API returns an answer, an optional clarifying question, and zero or more cards.
3. Answer text or the clarifying question is appended to the transcript.
4. Returned cards are validated, normalized, deduplicated, and merged into the conversation resource store.
5. The store reports how many resources were genuinely added.
6. Desktop updates the visible rail and announces additions. Mobile updates the trigger count and unread-new state without forcing the sheet open.
7. Selecting a filter derives a visible subset from the full collection.
8. Page reload or chat-component remount clears the transcript and resource state together because both are local state. Any future explicit clear-chat action must call the same combined reset path for the transcript, collection, filter, unread count, and bottom-sheet state.

Greetings, clarifying questions, conversational closures, network failures, and answers with no cards leave the existing resource collection unchanged.

## Resource Card Content

Both responsive surfaces use the same card component. A card can display:

- resource name;
- normalized resource type;
- authority or source hostname;
- concise explanation;
- deadline when present;
- verification state and relative verification time;
- safe external link to the official resource.

Missing optional fields are omitted rather than replaced with misleading placeholders. Unverified resources retain the current `link check pending` language.

## Error Handling

- A malformed resource card is skipped without rejecting valid cards from the same response.
- An invalid URL may still be accepted when a valid resource ID exists, but the card's external action is disabled until it has a valid URL.
- API, timeout, and parsing failures preserve all resources accumulated before the failed turn.
- Clipboard or other optional action failures must not affect the resource collection.
- A chat lifecycle reset, including page reload, is the only normal event that clears the collection.

## Accessibility

- The desktop rail is a labeled complementary region.
- Resource counts and new-resource announcements use a polite live region.
- Filter chips expose selected state and counts programmatically.
- The mobile trigger exposes its expanded state and controls relationship.
- The bottom sheet uses dialog semantics, contains focus while open, closes with Escape and a visible control, and restores focus to its trigger.
- Keyboard order remains chat first, followed by the resource workspace.
- Motion and panel transitions respect reduced-motion preferences.
- External links retain `noopener noreferrer` when opened in a new tab.
- Touch targets and contrast continue to meet the project's existing accessible UI conventions.

## Legacy Cleanup

- Remove the unused `src/app/ccny/AgentChat.tsx` implementation.
- Replace the `/ccny` page implementation with a server redirect to `/`.
- Remove imports, types, or styles used only by the deleted chat.
- Check internal links and update active navigation to use `/` directly.
- Preserve the `/ccny` redirect for bookmarks and older external references.
- Do not remove the standalone `/resources` pages, saved-resource components, submission flows, or `/admin` resource operations.

## Testing Strategy

### Unit tests

- canonical URL normalization;
- ID-first and URL-fallback deduplication;
- duplicate metadata merging and tag union;
- first-seen ordering;
- genuine-new counts versus duplicate updates;
- dynamic type labels, counts, and filtered subsets;
- filter fallback and full reset behavior.

### Component and integration tests

- assistant messages render answer text without resource cards;
- the first resource causes the desktop rail or mobile trigger to appear;
- resources from multiple turns accumulate in response order;
- repeated resources render only once;
- duplicate metadata updates the existing card;
- no-card and failed responses preserve the collection;
- filters show only types present and select the correct subset;
- mobile sheet open, close, focus restoration, unread clearing, and Escape behavior;
- the shared reset path clears transcript and resource workspace together.

### End-to-end verification

- exercise a multi-turn conversation that returns overlapping resources at a desktop viewport;
- repeat at a mobile viewport and verify the bottom sheet;
- verify keyboard-only use and the accessible dialog lifecycle;
- verify `/ccny` redirects to `/`;
- run lint, type-checking, relevant backend tests, and the production build;
- confirm no active imports reference the deleted legacy component.

## Acceptance Criteria

The feature is complete when:

1. No resource card renders inside an assistant message on the homepage.
2. The desktop right rail appears after the first resource and remains visible beside the conversation.
3. Mobile exposes the same resource collection through a non-auto-opening bottom sheet.
4. Resources accumulate across turns and every logical resource appears once.
5. A duplicate can refresh metadata without changing first-seen order or increasing the new count.
6. The filter bar contains only `All` and resource types present in the current collection, with accurate counts.
7. Page reload, component remount, or a future clear-chat action clears chat and resource state together; failures do not clear either prior transcript or resources.
8. The mobile sheet and desktop rail meet the stated keyboard and screen-reader behavior.
9. `/ccny` redirects to `/`, and the unused legacy chat implementation is removed.
10. Relevant automated checks and responsive browser verification pass.
