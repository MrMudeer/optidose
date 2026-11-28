# Milestone 3: Feature 2

**1. App link:** https://optidose-olive.vercel.app/

**2. Feature name:** Performance Monitor

**3. What it does (input → output):**
Input: the last 6 weeks of lab results for each injection point (water and salt left in the oil, oil in the water, and the chemical dose).
Output: a map with every point coloured by how it is doing (improving, stable, getting worse, off spec), a "needs attention" list, a before-and-after comparison for each point, and a short AI explanation of what is happening and what to do next.

**4. Steps to test:**
1. Open the link. The map shows 7 points: 3 red (off spec), 1 amber (getting worse), 2 blue (stable), 1 green (improving).
2. Click the green point (GC-7 Manifold A). Its chart shows water in the oil falling after the dose change, and the table shows before vs after (0.33 % → 0.22 %).
3. Click **Analyse**. You get 2–3 plain sentences on what is happening, why, and what to do. Switch to **Last 2 weeks** to compare a different period.

**5. Screenshots:** `screenshots/m3-monitor-map.png`, `screenshots/m3-monitor-point-ai.png`, `screenshots/m3-monitor-comparison.png`
