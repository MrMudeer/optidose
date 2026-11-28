# Milestone 2: Feature 1

**1. App link:** https://optidose-olive.vercel.app/dose-check

**2. Feature name:** Dose Check

**3. What it does (input → output):**
Input: the chemical pump rate, the crude oil flow and the latest lab results (water and salt left in the oil) for one injection point.
Output: the real dose in ppm (parts per million), whether it is too much, too little or right, what the chemical costs per year, and whether the oil still meets its quality limit.

**4. Steps to test (sample input):**
1. Open the link and click **Load sample** (GC-7 Manifold B: 200 L/day, 35,000 bbl/day, water 0.12 %, salt 4 PTB, KD 2.2/L).
2. You should see **35.9 ppm**, status **Overdosed**, cost **160,600 KD/yr**, water and salt **In spec**, and a possible saving of **44,423 KD/yr**.
3. Change the pump rate to **130**: the status turns **On target**. Or pick **GC-7 Flowline D** in the list to see **Wrong rate for current flow**.

**5. Screenshots:** `screenshots/m2-dose-check-sample.png`, `screenshots/m2-dose-check-flow-change.png`, `screenshots/m2-dose-check-mobile.png`
