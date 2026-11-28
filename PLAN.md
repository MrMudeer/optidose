# OPTIDOSE: build plan for today

Full background: docs/PROPOSAL.md. Rules and milestones: RULES.md.
This plan is the contest-sized slice. Anything not listed here waits.

## Timeline (Kuwait time)
| Time | Goal |
|---|---|
| now → 12:15 | Submit Milestone 1 (submissions/milestone-1-idea-canvas.md). Setup + first deploy live. |
| 12:15 → 13:30 | Feature 1 working on the live link → submit Milestone 2 |
| 13:30 → 15:00 | Feature 2 working on the live link → submit Milestone 3 (deadline 15:30, keep 30 min buffer) |
| 15:00 → 16:00 | Feature 3 → submit Milestone 4 |
| 16:00 → 16:30 | AI feature → submit Bonus |
| 16:30 → 17:00 | Feature freeze. README, before/after, final checks on the live link → submit Milestone 5 |

If behind schedule: cut polish, never cut "it works on the live link".

## App structure
- Home: OPTIDOSE overview for one illustrative gathering centre (GC-7) with 6 injection points,
  their status, and the headline potential saving in KD/year with BS&W vs spec. Links to each feature.
- One page per feature, each with a "Load sample" button, clear input panel and output panel.
- Banner on every page: "Illustrative data".
- No login, no database. Sample data in /data as JSON.

## Feature 1: Dose Check (Milestone 2)
Input: injection point, demulsifier pump rate (L/day), wet-crude flow (bbl/day), latest outlet BS&W (%) and salt (PTB), price per litre (KD).
Output: actual dose in ppm; status (overdosed / on target / underdosed / over-treat suspected / wrong rate for current flow);
annual chemical cost in KD; quality vs spec; one-line reason for the status.
Sample input: GC-7 manifold B: 200 L/day, 35,000 bbl/day, BS&W 0.12 %, salt 4 PTB, KD 2.2/L.
Done when: a judge clicks "Load sample", sees ppm + "Overdosed" + annual cost, and can edit numbers and see it update.

## Feature 2: Sweet-Spot Finder + Step-Down Plan (Milestone 3)
Input: dose vs outlet BS&W history for one injection point (editable table, or paste CSV), plus optional bottle-test results.
Output: U-shaped dose-response chart with the spec line; recommended dose (lowest dose that reliably meets spec + margin);
current vs recommended dose; annual KD saving with BS&W kept in spec; a step-down test plan
(−10 % step, sampling schedule, success criteria, roll-back rule, engineer-set floor).
Sample input: ~15 historical points spanning 20–55 ppm showing under-treat, sweet spot near 28–32 ppm, and over-treat above 45 ppm.
Done when: "Load sample" shows the curve, the recommended dose, the saving and the step-down plan.

## Feature 3: Vendor Comparison (Milestone 4)
Input: 2–4 demulsifier products: name, price per litre (KD), bottle-test results (dose vs residual BS&W) on the same sample;
current product and current dose.
Output: each product's sweet spot; cost per 1,000 bbl treated to spec; ranking; recommended "product + dose";
annual saving split into dose saving + product saving = total, with quality shown.
Sample input: Vendor A KD 2.2/L, Vendor B KD 3.0/L, Vendor C KD 2.6/L (as in PROPOSAL.md section 6 example).
Done when: "Load sample" shows Vendor B cheapest per 1,000 bbl despite the higher price, and the savings split.

## AI bonus: Lab Sheet Reader (+ "Why?" explanations if time allows)
What it does (one sentence): reads a photo or PDF of a lab report or bottle-test sheet, in Arabic or English and
including handwriting, and turns it into structured results (point, date, BS&W, salt, oil-in-water, dose) that feed the features above.
Why AI, not a fixed rule: lab sheets come in different layouts, languages and handwriting, so fixed parsing rules break; a vision model reads them
and gives a confidence per value, and the engineer confirms before anything is saved.
Sample inputs: 2 lab-sheet images in /public/samples (one typed English, one handwritten-style Arabic/English), with "Try sample" buttons.
Also accepts the judge's own upload.
Output: extracted table with confidence, "Confirm" sends values into Feature 1.
Stretch (only if time): "Why?" button that explains a recommendation using ONLY the computed numbers.

## Out of scope today (pitch as roadmap)
Predicted demand from emulsion fingerprint, full test tracker and lab schedule, tender support, blind testing,
other chemicals (same engine, different curve), real integrations, logins.
