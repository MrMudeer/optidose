# OPTIDOSE: build plan for today

Full background: docs/PROPOSAL.md. Rules and milestones: RULES.md.
This plan is the contest-sized slice. Anything not listed here waits.

## Timeline (Kuwait time)
| Time | Goal |
|---|---|
| now → 12:15 | Submit Milestone 1 (submissions/milestone-1-idea-canvas.md). Setup + first deploy live. |
| 12:15 → 13:30 | Feature 1 working on the live link (Milestone 2 not submitted yet) |
| now → | Build in this order: (a) rename + workflow shell + GC-4 point, (b) Sweet Spot, (c) Step-Down, (d) New analysis + AI explanation. Deploy and test live after each. |
| 15:00 → 16:00 | Feature 3 → submit Milestone 4 |
| 16:00 → 16:30 | AI feature → submit Bonus |
| 16:30 → 17:00 | Feature freeze. README, before/after, final checks on the live link → submit Milestone 5 |

If behind schedule: cut polish, never cut "it works on the live link".
Drop the AI bonus if it threatens Milestone 5.

## Live-link checks (every deploy)
- Public production URL, Vercel deployment protection OFF, tested signed-out in a fresh browser.
- For each feature test: "Load sample", an edited input, and an invalid input (clear error, no crash, no fake numbers).
- Build each milestone packet (link, name, input→output, steps, screenshots) as soon as its feature is live.

## App structure
- Home (first deploy): short intro + links to each feature. The GC-7 overview with 6 injection points
  and headline saving (with BS&W AND salt vs spec) is polish, added only if time allows.
- One page per feature, each with a "Load sample" button, clear input panel and output panel.
- Banner on every page: "Illustrative data".
- No login, no database. Sample data in /data as JSON.
- Settings (shared): BS&W spec 0.5 %, salt spec 10 PTB, safety margins; every savings figure shows BS&W and salt vs spec,
  and to-spec claims are hidden when either is missing.
- Safety margin (editable setting): default 0.2 percentage points of BS&W, so recommendations target BS&W ≤ 0.30 %
  against the 0.5 % spec. Features 2 and 3 use it to pick the lowest passing dose. Defaults live in data/settings-default.json.

## Dose Advisor: one workflow (measure → recommend)
- `/dose-advisor`: dropdowns Oil company → Oilfield → Injection point (illustrative lists), auto sample ID + date,
  today's crude readings (water, viscosity, sample temp, salinity, API), operation (production, separator temp,
  separation time, current dose, price) and today's outlet BS&W and salt. Picking a point prefills its usual values.
- `/dose-advisor/results`: recommended dose (lib/domain/recommend.ts): lowest dose that past readings show reliably
  keeps BS&W and salt within the margin, scaled by today's conditions vs the point's usual ones, kept inside the tested
  passing range; never cut while today's results are off spec. Shows action (reduce / increase / hold), saving with
  quality, past-readings chart, today vs usual, AI "Why this dose" (server-recomputed facts only), and "How to get there"
  (step-down plan). Save to sample history.
- `/history`: saved recommendations (filter by point, open, delete) and each point's past lab readings.
- Old `/sweet-spot` and `/step-down` redirect to `/dose-advisor`; their logic lives on inside the recommendation.
- Feature 2 (Milestone 3) is the Performance Monitor (home page).

## Feature 3: Vendor Comparison (Milestone 4)
Input: 2–3 demulsifier products: name, price per litre (KD), bottle-test results (dose vs residual BS&W and salt) on the same sample;
current product, current dose and one common wet-crude flow (for annual figures).
Output: each product's lowest passing dose (same selection logic as Feature 2); cost per 1,000 bbl to spec
(= dose ppm × 0.158987 L × KD/L); ranking; recommended "product + dose";
annual saving split into dose saving + product saving = total, with quality shown.
Sample input: Vendor A KD 2.2/L, Vendor B KD 3.0/L, Vendor C KD 2.6/L (as in PROPOSAL.md section 6 example).
Done when: "Load sample" shows Vendor B cheapest per 1,000 bbl despite the higher price, and the savings split.

## AI bonus: Lab Sheet Reader (+ "Why?" explanations if time allows)
What it does (one sentence): reads a photo of a lab report or bottle-test sheet, in Arabic or English,
and turns it into structured results (point, date, BS&W, salt, oil-in-water, dose) that feed the features above.
Why AI, not a fixed rule: lab sheets come in different layouts, languages and handwriting, so fixed parsing rules break; a vision model reads them
and gives a confidence per value, and the engineer confirms before anything is saved.
Sample inputs: 2 lab-sheet images in /public/samples (one typed English, one handwritten-style Arabic/English), with "Try sample" buttons.
Own upload (JPEG/PNG only, size-limited) added only once both samples work reliably on the live link. No PDF today.
Output: editable extracted table with confidence; unreadable values stay blank (never guessed); "Confirm" sends values into Dose Advisor.
Robustness: server-only OPENROUTER_API_KEY in Vercel; schema-validated response; timeout with a clear error.
"Why?" explanations: dropped today (roadmap).

## Out of scope today (pitch as roadmap)
Predicted demand from emulsion fingerprint, full test tracker and lab schedule, tender support, blind testing,
other chemicals (same engine, different curve), real integrations, logins.
