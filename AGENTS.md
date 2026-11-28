# OPTIDOSE: Codex project rules

Read CLAUDE.md (project rules and domain rules), PLAN.md and docs/PROPOSAL.md before reviewing.

When reviewing code, also check specifically:
- Domain maths is correct and units are consistent (ppm formula, L/day vs bbl/day, KD, cost per 1,000 bbl).
- Savings are never shown without quality vs spec.
- Products are compared on cost per 1,000 bbl to spec, not price per litre.
- The AI only receives computed results and cannot invent numbers.
- No API keys in client code.
- The feature serves the demo flow in PLAN.md.

When critiquing PLAN.md, also judge it against RULES.md and the judging criteria in it,
and flag anything that is too big to finish in the time left.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
