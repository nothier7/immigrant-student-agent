# Inclusive Brand Positioning Implementation Plan

## Goal

Broaden Dreamers Agent's visible brand positioning to immigrant, first-generation, and underrepresented students without altering school-specific resources, authentication rules, or backend behavior.

## Steps

1. Replace the homepage chat's CCNY-specific welcome headline with the approved inclusive audience line.
2. Update the root metadata description to the approved mission statement while retaining the `Dreamers Agent` title.
3. Replace the auth shell's `Immigrant Student Agent` label with `Dreamers Agent`; preserve factual CUNY email copy.
4. Extend the chat copy regression test to assert the new headline and reject the retired CCNY-specific wording.
5. Search public brand surfaces for retired phrases, then run frontend tests, TypeScript, changed-file lint, production build, and browser checks of the homepage and auth shell.

## Boundaries

Do not change the product name, resource titles, school labels, CUNY email requirements, API routes, resource retrieval, eligibility logic, or chat layout.
