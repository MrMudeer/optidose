OPTIDOSE: Demulsifier Optimization from Lab Data

One-liner: OPTIDOSE finds the right demulsifier dose and the right product for each injection point, using the lab results engineers already collect. It plans safe dose-reduction tests, compares vendors on cost per barrel treated to spec, and shows the combined savings in KD, with no sensors required. The same engine extends to other production chemicals.

Proposal · Final draft v1.0 · 28 Nov 2026 · Focus: demulsifier (our team's highest-cost chemical)

1. The problem
What demulsifier does

Oil comes out of the ground mixed with water, often as a stable water-in-oil emulsion. Demulsifier is injected to break the emulsion so the water separates and the crude meets sales and export specifications. Typical targets:

Water in crude (BS&W): less than 0.5% by volume
Salt: less than 10 pounds per thousand barrels (PTB)
How it's managed today (as described by our team)
Samples are taken by hand and carried to the lab; results come back days later.
Engineers calculate the new dose manually. There are no sensors or online system.
Doses are raised by trial and error until the crude meets spec.
Once it works, nobody tests a lower dose, so the overdose continues indefinitely.
Pump rates are often not re-scaled when production or water cut changes.
Why overdosing is a double problem

Demulsifier has a sweet spot:

Too little: water stays in the oil and the crude fails spec.
Too much: the extra chemical is wasted, and it can stabilize the emulsion again ("over-treat"), making separation worse.

So overdosing doesn't only cost money; it can also hurt crude quality and water quality. Engineers who see poor separation may respond by adding more, making it worse.

2. Evidence
2.1 Kuwait-specific evidence
Evidence	Source
Kuwait University study on four West Kuwait wells (KOC): demulsifier usage often rises with water content; droplet size (about 1–10 µm) and the resin-to-asphaltene ratio drive emulsion stability; the authors built an empirical model to predict demulsifier dosage from bottle tests and field data. This is the same approach OPTIDOSE automates	Alomair, Alqabandi, Malallah & Alajmi, Experimental investigation of crude oil emulsion physicochemical properties and demulsifier dosage prediction, SPE APOGCE 2015, SPE-176465-MS (Kuwait University)
Burgan field emulsions (Kuwait University, KFAS-funded, KOC samples): stability depends on asphaltenes, resins, waxes and solids; higher solids content means more stable emulsions; emulsion inversion found at about 50% water cut	Elsharkawy, Al-Sahhaf & Fahim, Kuwait University (AIChE 2006; J. Dispersion Sci. & Tech.)
West Kuwait tight emulsions: "tight emulsion phenomena" described as one of the most challenging problems in West Kuwait wells, due to asphaltenic crudes and high water cut. Um Gudair (Um-Ghdair) is described as one of KOC's most complex operations; 22 chemical formulations were screened in the lab before a field pilot	KOC authors' SPE abstracts, summarized on scite (1, 2); verify against the original papers
Rising water cut in Kuwait's main field: "a notable increase in water cut across multiple wells" in Burgan, with one well near 94% water cut	SLB case study with KOC
Water cut rises over time in KOC wells: one well reached 53% water cut within 6 months and 74% after 4 years	SLB / KOC case study
Produced water volumes keep increasing in KOC as fields mature	KOC author abstract summarized on scite; verify against the original paper
Wafra (Kuwait–Saudi joint operation): average water cut 80–85%	KGOC / SAC Joint Operations & Weatherford, NACE CORROSION 2018 paper 11037
Kuwait crude forms more stable emulsions than Arabian Light in comparative demulsifier tests	US Patent 4316806 (older source)

What this means for OPTIDOSE: Kuwaiti crudes form tight, asphaltene-stabilized emulsions, and water cut keeps rising. Demulsifier demand is therefore high and keeps changing, so a dose set once and never revisited is very likely wrong. Kuwait University researchers have already shown that dosage can be predicted from bottle tests and field data, and OPTIDOSE turns that into a day-to-day tool.

2.2 Gulf and industry evidence
Evidence	Source
Typical specs: less than 0.5 v/v% BS&W and less than 10 lbs salt per thousand barrels (some facilities use 0.2% BS&W)	Saudi Aramco R&D, OGST (2021); SPE PetroWiki
Saudi Aramco R&D: current practice is pre-screening plus field trials to find the optimum dose; field data can be analysed mathematically to find the optimum range	Saudi Aramco R&D, OGST (2021)
Saudi Aramco case: increased demulsifier consumption and separator upsets; emulsion tightness strongly correlated with asphaltene content	Al-Juraid & Kokal (1999)
Above a certain concentration, more demulsifier increases emulsion stability ("over treat")	US Patent 7373276
Overdosing can form a new emulsion and cause separator malfunction	US Patent 9295953
Sweet spot with under-treat and over-treat either side; a field dose was reduced to 25 ppm while still meeting 0.5% BS&W	US Patent 11124711
Dose in ppm should scale with wet-crude flow; re-test when crude or conditions change	US Patent 10472576
Well treatments (e.g. acidizing), workovers and seasonal temperature change emulsion behaviour and demulsifier needs	SPE PetroWiki
Chemical over-injection above 20% at a Middle East upstream operator	Emerson (2026)

Still to confirm with engineers: demulsifier spend, where it's injected (wellhead, manifold or gathering centre), and which lab tests are run and how often.

3. What OPTIDOSE is

A web application for production engineers, process/chemical engineers and lab staff that:

Turns manual lab reports and bottle tests into structured data.
Calculates the actual dose (ppm) at each injection point from current flow rates.
Estimates the sweet-spot dose range for each injection point.
Flags overdosed, underdosed and over-treated points.
Plans and tracks safe step-down tests.
Compares demulsifier products and vendors on proven cost per barrel treated to spec.
Combines both levers, right dose and right product, into one view of achieved and potential savings in KD, always alongside crude quality.

It uses only existing data: lab results, bottle tests, well/facility tests, pump settings and chemical prices. It is decision support: engineers set limits and approve every change.

4. Key concepts
4.1 Injection points

Demulsifier may be injected at the wellhead or downhole, at manifolds, or at the gathering centre / separation plant before separators. OPTIDOSE models each injection point and the stream it treats (which wells feed it), so it works at whichever level the operator uses.

4.2 Lab indicators for demulsifier
Indicator	What it shows	Where measured
BS&W in outlet crude	Main quality KPI: is enough water removed?	Crude after separators/dehydrators
Salt content (PTB)	Desalting performance	Export/sales crude
Oil in produced water (ppm)	Water quality; over-treat often shows up here	Separated water
Bottle test results	Water drop speed, interface quality, residual BS&W at several doses	Lab, from fresh samples
Interface / rag layer observations	Emulsion problems in vessels	Field / operator notes
4.3 Context that changes the right dose
Factor	Effect
Wet crude flow rate	Pump rate must scale with total fluid
Water cut	More water usually changes demand
Temperature (heaters, season)	Higher temperature usually separates more easily
Crude blend (wells online/offline)	Different crudes form different emulsions
Well treatments and other chemicals	Can temporarily stabilize emulsions
Wash water rate (desalting)	Affects salt removal and dose needs
5. How OPTIDOSE optimizes without sensors
5.1 Actual ppm, not pump setting

Using the latest flow rates (well or facility tests), OPTIDOSE converts the pump rate into the actual ppm in the treated stream:

Actual dose (ppm) = demulsifier rate ÷ wet-crude rate × 1,000,000

This catches points where production or water cut changed but the pump rate didn't.

5.2 Sweet-spot curve per injection point

OPTIDOSE plots historical dose (ppm) against outlet BS&W, and against oil-in-water where available. Because of over-treat, the curve is U-shaped, not just flat:

Left side: too little, so BS&W is too high
Bottom: the sweet spot, where spec is met at the lowest cost
Right side: too much, so no improvement, or worse quality

The recommended dose is the lowest dose that reliably meets spec, with a safety margin. Points with few data are strengthened by pooling with similar streams (same crude type, water cut band, temperature).

5.3 Bottle tests as a shortcut

When a bottle test is run (several doses on a fresh sample), OPTIDOSE digitizes it, fits the curve, and compares the lab sweet spot with the field dose. A field dose far above the bottle-test optimum is a strong signal to test lower. Bottle tests aren't perfect predictors of the field, so they guide tests rather than replace them.

5.4 Step-down testing
Reduce the dose by a safe step (e.g. 10%, engineer-configurable).
Sample outlet BS&W (and oil-in-water) at set intervals, e.g. after 24–48 hours of stable operation, then daily for a few days.
Still within spec with margin: keep it and propose the next step.
Near or over the limit: roll back to the last good dose.
Never below the engineer-set floor.
Quality got better after reducing? The point was over-treated; flag it and continue carefully.
5.5 Smart sampling and early warnings
Ranks which points to sample next by money at stake, uncertainty and active tests.
Flags "re-check" when context changes: a new well online, a water cut jump, a temperature change, a well treatment, or a different crude blend.
5.6 Predicting demulsifier demand before lab results

OPTIDOSE predicts how hard each emulsion is to break before the lab tests it, using the physicochemical properties studied by Kuwait University researchers on West Kuwait wells (Alomair et al., SPE-176465). Lab results then calibrate the prediction instead of being the only starting point.

Inputs

Input	Typical source	How often it changes	Role
Emulsion temperature	Wellhead / facility readings	Daily or seasonally	Live input
Pressure and operating conditions (choke, separator pressure, retention time)	Field and facility readings	Daily	Live input
Water cut and flow rates	Well tests	Weekly or monthly	Live input
Salinity	Routine produced-water analysis	Slowly	Periodic input
Resin-to-asphaltene ratio (R/As)	Crude characterization (SARA), often in reservoir or PVT reports	Very slowly (per reservoir)	Stored fingerprint
Surface-active materials / interfacial tension (IFT)	Specialist lab test	Slowly	Stored fingerprint
Water droplet size	Microscopy / particle analysis	With mixing and shear	Occasional input
Emulsion viscosity	Lab viscometer, or estimated from water cut and temperature	With water cut and temperature	Occasional input or estimate

How it works

Emulsion fingerprint. Slow-changing properties (R/As, surface-active materials, salinity) are stored once per well or reservoir and reused. They're re-measured only when the crude changes.
Stream blending. When several wells feed one injection point, their fingerprints are combined weighted by flow rate, so a new well coming online automatically changes the predicted demand.
Predicted tightness and dose range. A model estimates emulsion stability and the expected dose range from the fingerprint plus live conditions. It starts from relationships reported in Kuwaiti studies and is then calibrated locally:
Stability correlates with R/As; as R/As increases, emulsions become less stable (West Kuwait wells, Alomair et al.)
Small droplets (about 1–10 µm) strongly affect stability (Alomair et al.)
Higher solids content means more stable emulsions; emulsion inversion occurs at about 50% water cut (Burgan, Elsharkawy et al.)
Temperature, salinity, pressure and IFT were all studied as variables (Alomair et al.)
Calibration with lab data. Each new BS&W result or bottle test corrects the prediction for that point, so accuracy improves over time and fewer tests are needed to reach the sweet spot.
Prediction vs lab check. The app shows predicted and lab-calibrated dose side by side. A large gap lowers confidence and triggers a re-check.

What it enables

Early warnings without waiting for the lab: "Temperature dropped 8°C overnight: predicted demand up about 15%, sample today." "New low-R/As well joined GC-7: emulsion likely tighter, review the dose." "Water cut approaching 50%: emulsion behaviour may change."
Starting doses for new wells from their fingerprint instead of trial and error.
Richer explanations: "Higher dose recommended because R/As is low (tight emulsion) and the separator runs 10°C cooler than GC-3."

Limits

It does not replace final BS&W and salt testing for spec compliance. It reduces how many tests are needed and how quickly the right dose is reached.
Some inputs (R/As, IFT, droplet size) are lab tests themselves. The benefit is that they're done rarely and reused.
Relationships differ by field and crude (e.g. Burgan vs West Kuwait vs Wafra), so the model is calibrated per field or crude group.
6. Modules and features
Module 1: Lab Data Hub
AI lab-sheet reader: photo, scan or PDF of lab reports and bottle tests (Arabic or English, including handwriting), turned into structured data with confidence scores and human confirmation.
Bottle test digitizer: doses, water drop over time, interface quality and residual BS&W, turned into a fitted curve.
Data checks: missing values, impossible readings, unit mix-ups, stale samples.
Timeline per injection point: dose, BS&W, salt, oil-in-water, flow and events together.
Emulsion Profile: fingerprint per well or reservoir (R/As, surface-active materials/IFT, salinity, droplet size, viscosity), plus live operating conditions (temperature, pressure, water cut, flow), with flow-weighted blending per injection point.
Module 2: Dose Optimizer
Status per injection point: overdosed, on target, underdosed, over-treat suspected, or wrong rate for current flow.
Actual ppm calculator.
Sweet-spot estimate: U-curve, recommended range, confidence, and the bottle-test comparison.
Predicted demand: emulsion tightness and expected dose range from the Emulsion Profile and live conditions, before lab results, shown beside the lab-calibrated sweet spot.
Condition-change alerts: temperature drops, new wells online, water cut nearing about 50%, salinity shifts.
Recommendations list: ranked by annual KD saving and risk, with quality impact shown.
Module 3: Step-Down Test Manager
Test proposals: new dose, sampling plan, success criteria (BS&W and salt limits with margin), roll-back rule, floor.
Approval workflow: approve, edit or reject, with the reason recorded.
Test tracker: active tests, due samples, results, and automatic "hold / next step / roll back" alerts.
Lab schedule: prioritized sampling list.
Module 4: Savings & Vendor Comparison

Savings come from two levers that work together:

Right dose: cut each product down to its sweet spot (Modules 2 and 3).
Right product: pick the product with the lowest cost per barrel treated to spec for each crude.

The two depend on each other. A product's real cost is only known at its own sweet spot, and the best dose depends on which product is used. Module 4 evaluates them together, so the recommendation is always "this product at this dose", with the total saving vs today.

Key metric: cost per 1,000 barrels treated to spec, not price per litre.

Cost per 1,000 bbl to spec = sweet-spot dose (ppm) × price per litre × conversion factor

A product at KD 3.0/L that works at 20 ppm can be cheaper than one at KD 2.2/L that needs 35 ppm.

Why vendor comparison is needed: no single demulsifier works equally well on every crude, Kuwaiti crudes form tight, asphaltene-stabilized emulsions, and bottle-test methods aren't standardized, so vendors' own results are hard to compare fairly.

4a. Savings dashboard
Map and table of injection points by status.
Savings in KD, split by lever: dose savings, product savings and the combined total. Each is shown as achieved (proven by completed tests and trials) and potential (current recommendations), by point, facility and period.
Quality view: BS&W and salt vs spec, so savings are never shown without quality.
Stuck doses: raised and never reviewed.
Vendor check: litres invoiced vs injected vs lab-proven performance.
4b. Vendor comparison

Features

Standard bottle-test protocol: every candidate is tested the same way, on the same fresh sample, at the same temperature and mixing. The app records doses, water drop over time, interface quality and residual BS&W, and fits each product's sweet-spot curve. Tests that break the protocol (e.g. aged samples) are flagged.
Blind testing (optional): products are coded A, B, C so testers don't know the vendor.
Vendor scorecard per crude or injection point:
Criterion	What it measures
Cost per 1,000 bbl to spec	Real cost at each product's own sweet spot
Quality	BS&W, salt, oil-in-water at that dose
Separation speed	Water drop rate (important for short retention times)
Interface quality	Clean interface vs rag layer
Robustness	Performance across temperature, water cut and salinity changes
Over-treat risk	How sharply quality worsens above the sweet spot
Field performance	Results from field trials, not only bottle tests
Supply & service	Delivery reliability, local stock, technical support
HSE	Flash point, toxicity, handling requirements
Field trial manager: a controlled product switch at one injection point. Record a baseline, switch product, step down to the new product's sweet spot, compare cost and quality, and roll back if limits are crossed.
Product-to-crude matching: uses the Emulsion Profile (R/As, IFT, salinity, droplet size) to suggest which products to shortlist for a well, field or crude type, based on past results with similar fingerprints.
Tender support: ranks offers by proven cost per barrel to spec and scorecard results. The award decision stays with procurement and follows tender rules.
Ongoing performance tracking: each product's cost and quality tracked over months, linked to the vendor check in 4a.
Combined recommendation: for each point, the best "product + dose" option, with the saving split into dose and product parts, feeding straight into the savings dashboard.

Example (illustrative numbers)

Product	Price/L	Sweet spot	Cost per 1,000 bbl	BS&W	Verdict
Vendor A (current)	KD 2.2	38 ppm	Highest	0.18%	Overdosing-prone
Vendor B	KD 3.0	21 ppm	Lowest	0.15%	Recommend field trial
Vendor C	KD 2.6	30 ppm	Middle	0.24%	Slow water drop

Guardrails

Decision support for engineers and procurement; it does not award contracts.
Comparisons are only shown as valid when the standard protocol was followed.
Field trials follow the same step-down and roll-back rules as dose tests.
Standardized and blind testing may need to be written into vendor contracts.
AI Assistant (across all modules)
"Why?" explains each recommendation: "Outlet BS&W stayed at 0.2% across 30–45 ppm; bottle test optimum is 28 ppm; current dose 45 ppm."
Plain Arabic or English questions: "Which points are most overdosed?", "What did we save this month?"
Grounded answers only: reads computed results and never invents numbers.
7. Main workflows

Engineer: weekly review

Review the top recommendations by KD saving and the quality status.
Open an injection point: U-curve, bottle-test comparison, explanation.
Approve a step-down test, and the sampling plan goes to the lab.

Lab: entering results

Upload a photo of the lab sheet or bottle test.
Confirm the extracted values.
Results attach to the injection point and update any active test.

Supervisor / manager: oversight

Savings achieved vs potential, split into dose and product savings, alongside crude quality vs spec.
Overdue tests and stuck doses.
Monthly vendor check.

Engineer + lab + procurement: comparing products

Engineer selects candidate products (or the app suggests a shortlist from the Emulsion Profile).
Lab runs the standard bottle-test protocol on one fresh sample, optionally blind-coded.
App fits each product's sweet spot and builds the scorecard on cost per 1,000 bbl to spec.
Engineer approves a field trial for the best candidate; the app manages switch, step-down and comparison.
Results update the savings dashboard (product saving), and procurement uses the proven results in the next tender evaluation.
8. Where AI is used
Component	Method
Lab-sheet and bottle-test reading	Vision + LLM extraction, confidence scores, human confirmation
Sweet-spot estimate	U-shaped dose-response fitting, pooled across similar streams (hierarchical / Bayesian)
Predicted demand before lab results	Regression / ML model on emulsion fingerprint (R/As, IFT, salinity, droplet size, viscosity) and live conditions (temperature, pressure, water cut), used as a prior and updated with each lab result
Vendor comparison	Per-product sweet-spot curve fitting from standardized bottle tests and field trials; product-to-crude matching using Emulsion Profile similarity
Context change detection	Rules and models on flow, water cut, temperature and well events
Test and sampling priority	Expected saving × confidence ÷ risk
Explanations and Q&A	LLM grounded only in computed results
Limits and approvals	Humans. Engineers set floors, spec margins and approve changes
9. Data model
Entity	Key fields
Facility / gathering centre	name, separator/dehydrator/desalter train, spec limits
Injection point	location (well / manifold / facility), demulsifier product, pump rate (L/day), floor, target range
Stream	injection point, contributing wells, crude type
Flow test	date, oil rate, water rate, water cut, temperature
Emulsion profile (fingerprint)	well or reservoir, R/As ratio, surface-active materials / IFT, salinity, droplet size, emulsion viscosity, date measured, source
Operating conditions	date, point, emulsion temperature, wellhead / separator pressure, choke, retention time
Lab result	date, point, indicator (BS&W, salt PTB, oil-in-water…), value, unit, method, source document
Bottle test	date, sample point, doses tested, water drop vs time, interface notes, residual BS&W
Event	date, type (well online/offline, treatment, temperature change), affected points
Dose change	point, old/new rate, date, reason, approved by
Step-down test	point, from/to dose, sampling plan, criteria, status, outcome
Chemical price / invoice	product, price per litre (KD), litres billed per month
Demulsifier product	vendor, product code (blind code optional), price per litre, HSE data (flash point, toxicity), supply terms
Product comparison test	date, sample point, sample age, temperature, products and doses tested, water drop vs time, interface quality, residual BS&W, protocol compliance
Field trial	point, baseline product/dose, trial product/dose, dates, cost and quality before/after, outcome
Vendor scorecard	product, crude / point, cost per 1,000 bbl to spec, criteria scores, last updated
10. Savings calculation

Total annual cost per injection point

Annual cost = dose rate (L/day) × 365 × price per litre

Saving vs today, split into two levers

Dose saving    = (current rate − sweet-spot rate, same product) × 365 × current price
Product saving = (current product cost at its sweet spot) − (best product cost at its sweet spot)
Total saving   = current annual cost − annual cost of the recommended product at its sweet spot
Achieved savings come only from completed step-down tests and successful field trials.
Potential savings come from current recommendations, shown with a confidence level.
Quality is always shown with savings: a saving only counts if BS&W and salt stayed within spec.

Example (illustrative only): one injection point treating the same stream.

Option	Product price	Rate	Annual cost
Today: Vendor A, overdosed	KD 2.2/L	200 L/day	KD 160,600
Vendor A at its sweet spot (dose lever)	KD 2.2/L	160 L/day	KD 128,480
Vendor B at its sweet spot (dose + product levers)	KD 3.0/L	90 L/day	KD 98,550

Dose saving: about KD 32,100/year. Product saving on top: about KD 29,900/year. Total: about KD 62,000/year for one point, with BS&W kept within spec.

11. Safety and guardrails
No pump control: recommendations only, with engineer approval for every change.
Spec margin: recommendations keep BS&W and salt comfortably below spec, not at the limit.
Floors per injection point, set by engineers.
Gentle steps with automatic roll-back alerts.
Re-check triggers whenever operating conditions change.
Full audit trail and transparent assumptions and confidence for every recommendation.
12. Limitations
Accuracy depends on sampling frequency and lab data quality.
Bottle tests don't perfectly predict field behaviour; field step-down tests confirm.
Mixing quality at the injection point affects performance, and the app can't fix poor mixing (though it can flag it).
It complements sensor-based systems (e.g. online BS&W analyzers) and can use their data if added later.
13. Extending to other chemicals

The engine is chemical-agnostic. Each chemical plugs in with its own indicators, curve shape and limits:

Chemical	Main indicators	Curve shape
Demulsifier (first)	BS&W, salt PTB, oil-in-water, bottle tests	U-shaped (over-treat)
Corrosion inhibitor	Iron/manganese, coupons, residual inhibitor	Plateau
Scale inhibitor	Calcium/barium, residual inhibitor	Plateau above minimum inhibitor concentration
Biocide	Bacteria counts	Plateau
H₂S scavenger	Residual H₂S	Near-linear to target
Paraffin / asphaltene inhibitor	Deposit tests, pressure drop	Plateau
Oxygen scavenger	Dissolved oxygen	Near-linear to target

The same modules (Lab Data Hub, Dose Optimizer, Step-Down Test Manager, Savings & Vendor Comparison) are reused. Only the indicator set, curve shape and target ranges change.

14. Position vs existing solutions
Existing	Needs / limitation	OPTIDOSE
Sensor-based optimizers (SLB Delfi production chemicals, Baker Hughes Leucipa, online BS&W control systems)	Sensors, online analyzers, automated pumps	Works with lab data and bottle tests only
Chemical vendors' service programmes	Vendor-managed, paid by volume; each vendor tests its own product	Operator-side and independent; compares vendors fairly on cost per barrel to spec
Excel and experience	Engineer time, inconsistent	Systematic, tracked, enforced step-downs, with quality shown
15. Open questions
[ ] Where is demulsifier injected: wellhead/downhole, manifolds, or gathering centres?
[ ] Which lab tests are run (BS&W, salt, oil-in-water, bottle tests), and how often?
[ ] What are the spec limits used (BS&W %, PTB)?
[ ] How are flow rates and water cut recorded, and how often?
[ ] Who sets the dose today: operator engineers or the chemical vendor?
[ ] Approximate demulsifier spend (KD/year) for one facility?
Sources
Kuwait
Alomair, O., Alqabandi, S., Malallah, M., Alajmi, A., Experimental investigation of crude oil emulsion physicochemical properties and demulsifier dosage prediction, SPE/IATMI APOGCE 2015, SPE-176465-MS: https://pure.ku.edu.kw/en/publications/experimental-investigation-of-crude-oil-emulsion-physicochemical-/
Elsharkawy, A., Al-Sahhaf, T., Fahim, M. (Kuwait University), Effect of inorganic solids, wax to asphaltene ratio, and water cut on the stability of oilfield emulsions, AIChE 2006: https://proceedings.aiche.org/conferences/aiche-annual-meeting/2006/proceeding/paper/76g-effect-inorganic-solids-wax-asphaltene-ratio-and-water-cut-on-stability-oilfield-emulsions
Elsharkawy et al., Burgan field water-in-crude emulsion stability, Journal of Dispersion Science and Technology: https://informahealthcare.com/doi/abs/10.1080/01932690802597756
Elsharkawy et al., On the Stability of Water-in-Crude Oil Emulsions (Burgan samples), AIChE 2006: https://skoge.folk.ntnu.no/prost/proceedings/aiche-2006/data/papers/P46942.pdf
KOC authors on West Kuwait tight emulsions and the Um Gudair pilot (SPE abstracts, via scite): https://scite.ai/authors/hamad-al-rashidi-OAOxOn · https://scite.ai/authors/talal-al-azmi-3W89A
KOC authors on increasing produced water (SPE abstract, via scite): https://scite.ai/authors/saleh-mohammed-al-jabri-19K8n?page=0
SLB / KOC, Burgan water cut case study: https://www.slb.com/resource-library/case-study-with-navigation/rpin/hi-ex-cement-koc-cs
SLB / KOC, downhole water sink case study: https://www.slb.com/resource-library/case-study/al/esp-downhole-water-sink-koc-kuwait-cs
KGOC / SAC Joint Operations & Weatherford, Wafra prolonged shutdown methodology, NACE CORROSION 2018: https://weatherford.com/documents/papers/2018/methodology-adopted-to-minimize-the-risk-for-oil-and-gas-surface-facility-during-a-prolonged-shutdow
US Patent 4316806 (Kuwait crude emulsion stability vs Arabian Light): https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4316806
Gulf and industry
Al-Juraid, J., Kokal, S. (Saudi Aramco), Quantification of various factors affecting emulsion stability, 1999: https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi...........a61998abfa28a85081a7644602fb6726
SPE PetroWiki, Oil demulsification: https://petrowiki.spe.org/Oil_demulsification
Raynel et al., Saudi Aramco R&D, A new method to select demulsifiers and optimize dosage at wet crude oil separation facilities, OGST (2021): https://ogst.ifpenergiesnouvelles.fr/10.2516/ogst/2020096
SPE PetroWiki, Oil demulsifier selection and optimization: https://petrowiki.spe.org/Oil_demulsifier_selection_and_optimization
US Patent 7373276 (over-treat): https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7373276
US Patent 9295953 (overdosing can form a new emulsion): https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9295953
US Patent 11124711 (sweet spot; field dose reduced while meeting spec): https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11124711
US Patent 10472576 (dose in ppm scaled to wet-crude flow; re-test on changes): https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10472576
Emerson, Reducing Chemical Over-Injection… (2026): https://www.emersonautomationexperts.com/2026/measurement-instrumentation/reducing-chemical-over-injection-and-capex-through-control-grade-injection-strategies/
SLB, Production Chemicals Optimization on Delfi: https://www.slb.com/well-production/production-chemicals/delfi-production-chemicals
Baker Hughes, Leucipa Chemicals Optimizer: https://www.bakerhughes.com/oilfield-services-and-equipment-digital/leucipa-automated-field-production-solution/leucipa-services/leucipa-chemicals-optimizer