# OPTIDOSE: project rules

## What this is
OPTIDOSE is a web app for oil-field production/process engineers and lab staff. It finds the right
demulsifier dose and product for each injection point, using lab results only (no sensors).
Full background: docs/PROPOSAL.md. What we are building right now: PLAN.md. Contest rules: RULES.md.

## Stack
- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui (via the shadcn MCP)
- Charts: shadcn charts (Recharts)
- Data: seeded demo data in /data (JSON), app state in the browser. No database, no logins.
- AI: one server-side module (lib/ai.ts) so the provider can be swapped by env var. Keys only in .env, never in client code.
- Hosting: Vercel, auto-deploy from main.

## Domain rules (never break these)
- Actual dose (ppm) = demulsifier rate ÷ wet-crude rate × 1,000,000 (use consistent units).
- Spec limits come from settings (default BS&W < 0.5 % vol, salt < 10 PTB). Recommendations keep a safety margin below spec.
- The dose-response curve is U-shaped (under-treat, sweet spot, over-treat). Recommended dose = lowest dose that reliably meets spec + margin.
- Savings are ALWAYS shown together with quality (BS&W, salt vs spec).
- Compare products on cost per 1,000 bbl treated to spec, never price per litre.
- Achieved savings = only completed tests/trials. Potential savings = recommendations, with confidence.
- The AI never invents numbers: explanations and Q&A use only computed results passed to it.
- The app recommends; engineers approve. Nothing controls pumps.
- All demo data is clearly labelled "Illustrative data".

## Code conventions
- Domain maths lives in /lib/domain as pure, unit-tested functions (ppm, curve fit, savings, cost per 1,000 bbl).
- UI components never do domain maths themselves; they call /lib/domain.
- Keep units explicit in variable names (rateLPerDay, flowBblPerDay, doseppm).

## Model routing
- Time is short today: skip Stitch exploration rounds. Do ONE quick design direction (serious, industrial, dark, data-dense), save DESIGN.md, move on.
- Opus: planning, the curve-fitting and savings logic, design decisions.
- Sonnet: routine UI, styling, small fixes.
- Codex: plan critique and code review (follows its AGENTS.md rules).
- Antigravity: README, tests, codebase questions only.

## Contest priorities (see RULES.md)
- Judges test the LIVE link themselves. A feature that doesn't work scores 0. Working beats pretty.
- Every feature page has a "Load sample" button, a clear input panel and a clear output panel.
- No login. Banner: "Illustrative data".
- After each feature: test it on the deployed Vercel URL with Playwright, then take 1–3 screenshots
  into /submissions/screenshots/ for the milestone.
- Follow the timeline in PLAN.md. If behind, cut polish, not working features.
- No video is needed.
- Submissions (/checkpoint output, README, before/after) must be SHORT and in plain language a non-engineer judge
  understands in under a minute: answer each requested item in 1–3 sentences, no jargon without a short explanation,
  no extra sections beyond what the milestone asks for.
