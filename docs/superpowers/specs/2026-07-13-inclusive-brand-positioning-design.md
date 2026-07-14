# Inclusive Brand Positioning Design

## Context

Dreamers Agent should welcome a broader audience than CCNY students while preserving the project's original focus on people who face structural barriers in higher education. The product name remains `Dreamers Agent`.

## Approved Positioning

The primary audience language is:

> Immigrant, first-generation, and underrepresented students

This phrase replaces CCNY-specific or immigrant-only language only where the text is functioning as product branding or general audience positioning.

## Visible Copy Changes

### Homepage chat

Replace the CCNY-specific opening headline with:

> Hi — ask about tuition, scholarships, and support for immigrant, first-generation, and underrepresented students.

The chat layout, composer, privacy note, and resource workspace remain unchanged.

### Site metadata

Use a concise description aligned with the same audience:

> Guidance and trusted resources for immigrant, first-generation, and underrepresented students.

The page title remains `Dreamers Agent`.

### Authentication shell

Replace the visible `Immigrant Student Agent` label with `Dreamers Agent` so authentication screens use the product's retained name. CUNY email labels and validation messages remain because they describe the current authentication requirement rather than the brand audience.

## Factual and Operational References

Do not remove CCNY or CUNY when the text identifies:

- an actual school, campus hub, or official authority;
- a resource title or destination;
- a school selector or profile value;
- a CUNY email or authentication requirement;
- routing, API, resource retrieval, or backend behavior.

This pass does not claim that the current resource inventory or school integrations are broader than they are.

## Testing and Verification

- Update the chat copy regression test to assert the inclusive headline and reject the old CCNY-specific headline.
- Add or extend metadata and auth-shell coverage where practical.
- Search public brand surfaces for the retired `for CCNY students` and `Immigrant Student Agent` phrases.
- Run frontend tests, TypeScript, changed-file lint, production build, and a browser check of the homepage and auth shell.

## Non-goals

- No product rename.
- No global replacement of CCNY/CUNY.
- No changes to school routing, login policy, resource data, or backend eligibility logic.
- No broader chat redesign.
