# Lean Chat UI Cleanup Design

## Context

The conversation resource workspace now owns resource discovery, metadata, filtering, and outbound links. The chat should therefore stay focused on the student's question and the assistant's guidance instead of repeating discovery controls or resource URLs.

## Approved Scope

This pass makes only three visual and behavioral changes:

1. Remove the homepage's `Try one` label and suggested-question buttons.
2. Remove the blue radial gradient from the desktop resource panel header and use the existing flat card surface.
3. Keep resource names in assistant prose as plain text while keeping URLs and outbound resource actions exclusively in the resource panel.

The broader chat layout, typography, composer, resource accumulation, deduplication, filters, unread behavior, and mobile bottom sheet are unchanged.

## Resource Link Policy

The URL policy is enforced at two layers:

- The resource-bank synthesis prompt and legacy fallback-agent prompt explicitly tell the model not to include URLs or Markdown links in `answer_text`. Resource names may still appear when they make the guidance understandable.
- The React Markdown renderer is the safety boundary. Named links render as plain text. Bare URL labels render nothing. This prevents a model response from reintroducing a full URL even if it ignores the prompt.

Resource cards remain the canonical interactive surface. They retain their verified metadata and external links.

## Component Changes

### `Chat`

- Delete the suggestions constant and the complete suggestion block from the empty state.
- Preserve the initial heading, primary input, privacy copy, and informational disclaimer.
- Replace clickable Markdown anchors with a small renderer that returns a plain-text label or suppresses a bare URL.

### `ResourcePanel`

- Remove only the radial-gradient background utility from the panel header.
- Preserve borders, spacing, hierarchy, filter controls, live status, and announcement behavior.

### Backend prompts

- Update both the canonical resource-bank synthesis prompt and the legacy agent prompt so answer prose references resource names without URLs or links.
- Continue returning resource URLs in structured cards and sources; the panel still needs them.

## Testing and Verification

- Extend the chat integration test to prove the empty state has no suggestion controls.
- Add a response containing a named Markdown link and a bare URL; verify the transcript contains no anchor or full URL while the resource remains clickable in the panel.
- Run the focused frontend suite, backend suite, TypeScript, changed-file lint, and the production build.
- Browser-check the lean empty state and a resource-bearing conversation on desktop and mobile.

## Non-goals

- No broader chat redesign.
- No resource card or filter redesign.
- No changes to resource identity, accumulation, or persistence.
- No changes to the assistant's substantive guidance beyond removing URLs and links from prose.
