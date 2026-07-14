# Lean Chat UI Cleanup Implementation Plan

## Goal

Make the chat surface leaner by removing suggested questions, flattening the resource panel header, and keeping resource URLs exclusively in structured resource cards.

## Steps

1. Update `Chat.tsx`:
   - remove the suggestion constant and empty-state suggestion controls;
   - render named Markdown links as plain text;
   - suppress bare URL labels in assistant prose.
2. Update `ResourcePanel.tsx`:
   - remove the radial-gradient header background while preserving its layout and controls.
3. Update both backend prompt paths:
   - tell the canonical synthesis model and legacy fallback model to reference resource names without URLs or Markdown links.
4. Extend regression coverage:
   - verify the lean empty state;
   - verify URLs cannot render inside the chat transcript while panel cards remain clickable;
   - verify the panel header has no gradient;
   - verify both backend prompts enforce the URL policy.
5. Run frontend and backend tests, TypeScript, changed-file lint, production build, and responsive browser verification.

## Boundaries

Do not alter the composer, chat typography, resource cards, filters, accumulation, deduplication, unread behavior, or mobile sheet layout.
