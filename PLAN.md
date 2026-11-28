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

## Workflow for one injection point (Features 1 + 2)
Step indicator on top of each step page: **1 Dose Advisor → 2 Sweet Spot → 3 Step-Down Plan**.
Each step has its own URL and its own "Load sample", so a judge can test any step alone.
The point travels in the URL (`?point=gc4-manifold-a`; step 3 also gets `&doseppm=28`).
Routes: `/dose-advisor` and `/dose-advisor/results` (step 1), `/sweet-spot` (step 2),
`/step-down` (step 3). `/dose-check` redirects to `/dose-advisor`.
Sample points: **GC-4 manifold A** (default sample, from data/sample-sweetspot.json: 286.2 L/day, 40,000 bbl/day = 45 ppm,
band 28–32 ppm, BS&W 0.22 %, salt 5.3 PTB, KD 2.2/L) and **GC-7 manifold B** (second sample). Existing GC-7 points stay.
GC-4 manifold A is added to data/injection-points.json with canonical id `gc4-manifold-a`; its history links to that id.
URL handling: no `?point` → GC-4 A; unknown point → GC-4 A with a short notice; URL values (point, doseppm) are treated as
unverified input and validated. "Load sample" resets both the form and the URL. The `/dose-check` redirect keeps the query.
A point with no history (e.g. GC-7 B on Sweet Spot) shows an empty editable table and "Insufficient evidence".

Safety margin (decision, from data/settings-default.json): one settings helper in lib/domain used by every step and Vendors.
Spec is strict (value ≥ spec = off spec). Aim is inclusive: BS&W ≤ spec − 0.2 percentage points (0.30 %), salt ≤ 80 % of spec (8 PTB).
An aim ≤ 0 is rejected as an invalid setting. Dose Check tests updated to match.

## Feature 1: Dose Advisor (Milestone 2)
Two pages, no tabs:
- `/dose-advisor` (inputs): 1 Extraction point (company, oilfield, well / point ID with known-point suggestions, sample ID,
  date), 2 Crude oil properties (water content % vol, viscosity cP, sample temperature °C, water salinity mg/L, API gravity),
  3 Production and operating conditions (production bbl/day, separator °C, separation time min, current dose ppm,
  optional KD/L). "Load sample" (GC-4 Manifold A) and **Get AI prediction**. Sample history (browser) under the form.
- `/dose-advisor/results?…` (inputs travel in the URL): current vs predicted dose, dosage-vs-water-separation chart,
  daily chemical use (L/day, KD/day), how each property moved the dose, AI "Why this dose" (server recomputes; the AI
  gets only those values), Save to sample history, Edit inputs, and "Find sweet spot →" when the well is a known point.
- Numbers come from the OPTIDOSE dose model in lib/domain/screening.ts; the AI explains, it never produces numbers.
  Sample predicts 28.5 ppm (current 45), in line with Sweet Spot's 28 ppm for GC-4 Manifold A.
- The old Quick check (pump rate → ppm vs band) is removed from the UI; its logic still powers the Overview.

## Feature 2: Sweet Spot + Step-Down Plan (Milestone 3)
### Step 2: Sweet Spot (`/sweet-spot?point=…`)
Input: editable table of dose (ppm) vs outlet BS&W (%) and salt (PTB) history for the point, plus current dose,
wet-crude flow and KD/L. "Load sample" = GC-4 manifold A (15 points, 20–55 ppm).
Rows are sorted and grouped by dose. A dose "passes" only if every repeat at that dose has BS&W ≤ aim AND salt ≤ aim.
Recommended dose = lowest passing dose whose next tested dose (≤ 5 ppm higher) also passes (neighbour support).
No fitted curve is used for the recommendation; the chart joins the measured points (averaged per dose) and shows gaps.
Guards: reject invalid rows; need ≥ 5 distinct doses and a failing dose below the recommendation; recommend only inside the
tested range; otherwise "Insufficient evidence" and no saving. "U-shaped" is only claimed if a failing dose exists above the
passing run. The bottle test only corroborates when it is for the same point id.
Output: U-curve chart (BS&W vs dose) with spec line, aim line, passing band and recommended dose; current vs recommended dose;
potential saving KD/yr with BS&W and salt at the recommended dose (measured) and a confidence label
(High = ≥ 2 passing neighbours + bottle test agrees within 3 ppm; Medium = 1 neighbour; Low = otherwise).
Sample result: recommended 28 ppm (BS&W 0.24 %, salt 5.6 PTB; 30 and 32 ppm support it), passing run 28–45 ppm,
current 45 ppm, potential saving ≈ KD 86,822/yr.
Button **"Plan step-down →"** opens step 3 with the recommended dose.

### Step 3: Step-Down Plan (`/step-down?point=…&doseppm=…`)
Input: current dose, target dose (from step 2), engineer-set floor (default = target), step size (default −10 %),
hold time per step (default 3 days), flow, KD/L. "Load sample" = GC-4 A, 45 → 28 ppm.
Steps clamp at max(target, floor); inputs validated (target < current, step 1–50 %, finite step count ≤ 20); a target from the
URL that Sweet Spot did not support shows "unverified target".
Output: table of steps (dose ppm, pump rate L/day, days, projected cumulative saving labelled Potential), sampling schedule
(BS&W + salt twice a day), success rule (every scheduled sample in the hold ≤ aim before moving on), roll-back rule
(any sample > aim → back one step; any ≥ spec → back one step at once and alert; first roll-back = the approved starting dose),
total trial length, and "Engineer approval required". No pump control. Achieved savings only after a completed trial.
Sample: five holds at 40.5, 36.5, 32.8, 29.5 and 28 ppm = 15 days.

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
