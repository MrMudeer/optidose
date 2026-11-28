# START HERE: prompts to paste into Claude in Orca, in order

## 0. Before you start (you, 5 min)
- Submit Milestone 1 now: copy submissions/milestone-1-idea-canvas.md into the form. Fill in the focus area first.
- Get a Gemini API key (aistudio.google.com) for the in-app AI. Keep it out of chats and code.
- Make sure `npx vercel login` is done.

## 1. Plan check (5 min)
Read CLAUDE.md, RULES.md, PLAN.md and docs/PROPOSAL.md. Have Codex critique PLAN.md against RULES.md
(one round, focus on what could fail for judges and what's too big for the timeline).
Show me the revised plan in under 15 lines and wait for my OK.

## 2. Setup + first deploy (20–30 min)
Set up the project as described in CLAUDE.md: Next.js + TypeScript + Tailwind + shadcn (via the shadcn MCP),
dark theme, layout with a home page and nav for the 3 features + AI Lab Reader, an "Illustrative data" banner,
lib/ai.ts using Gemini via GEMINI_API_KEY (server-side only), .env.example, lint + typecheck scripts.
Do ONE quick design direction (serious, industrial, dark, data-dense) and save it as DESIGN.md. Don't iterate on it.
Commit, push, link to Vercel, connect the GitHub repo for auto-deploy, add GEMINI_API_KEY to Vercel (ask me for it),
deploy, and give me the live link. Check the live link with Playwright.

## 3. Feature 1: Dose Check (Milestone 2)
Build Feature 1 exactly as in PLAN.md. Domain maths first in /lib/domain with unit tests, then the page
with "Load sample". Have Codex review. Deploy, test the LIVE link with Playwright, save 2 screenshots to
/submissions/screenshots/. Then run /checkpoint with the Milestone 2 requirements from RULES.md.

## 4. Feature 2: Sweet-Spot Finder + Step-Down Plan (Milestone 3, deadline 15:30)
Same loop as Feature 1.

## 5. Feature 3: Vendor Comparison (Milestone 4)
Same loop.

## 6. AI bonus: Lab Sheet Reader
Build it as in PLAN.md. Create 2 realistic sample lab-sheet images in /public/samples (one typed English,
one handwritten-style mixed Arabic/English) with "Try sample" buttons. Also allow upload.
Test both samples on the LIVE link. Then /checkpoint with the Bonus requirements from RULES.md.

## 7. Final (by 16:30 feature freeze)
Write README.md (app name, problem, features, how to use, with steps and sample inputs) and a 2–3 line before/after.
Test every feature on the live link in a fresh browser with Playwright. Then /checkpoint with the Milestone 5 requirements.
