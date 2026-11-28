---
name: OPTIDOSE Analytics
colors:
  background: '#070D18'
  surface: '#0F1A2C'
  surface-raised: '#15233A'
  surface-overlay: '#1B2B45'
  hairline: '#1E2D45'
  hairline-strong: '#2A3D5C'
  input-border: '#5A6F91'
  text-primary: '#E6ECF5'
  text-secondary: '#9AABC4'
  text-tertiary: '#8395B2'
  primary: '#2FD3F5'
  primary-hover: '#6FE3FA'
  primary-pressed: '#4482F0'
  on-primary: '#04121C'
  primary-soft: 'rgba(47, 211, 245, 0.12)'
  chart-1: '#2FD3F5'
  chart-2: '#4C8DFF'
  chart-3: '#3F6FD1'
  chart-4: '#BFD6FF'
  chart-5: '#7A8BA8'
  chart-grid: 'rgba(154, 171, 196, 0.08)'
  chart-spec: '#C9D4E5'
  status-on-target: '#4FC08D'
  status-overdosed: '#EF6F6C'
  status-underdosed: '#F39A4E'
  status-overtreat: '#A98BF5'
  status-neutral: '#8395B2'
typography:
  fontFamily: Inter
  hero-figure:  { fontSize: 44px, lineHeight: 48px, fontWeight: '600', letterSpacing: -0.02em, numeric: tabular-nums }
  kpi-figure:   { fontSize: 32px, lineHeight: 36px, fontWeight: '600', letterSpacing: -0.02em, numeric: tabular-nums }
  metric:       { fontSize: 20px, lineHeight: 28px, fontWeight: '500', letterSpacing: -0.01em, numeric: tabular-nums }
  page-title:   { fontSize: 24px, lineHeight: 32px, fontWeight: '600', letterSpacing: -0.015em }
  section-title:{ fontSize: 15px, lineHeight: 22px, fontWeight: '600', letterSpacing: -0.005em }
  body:         { fontSize: 14px, lineHeight: 22px, fontWeight: '400' }
  label:        { fontSize: 13px, lineHeight: 18px, fontWeight: '500' }
  caption:      { fontSize: 12px, lineHeight: 16px, fontWeight: '400' }
  unit:         { fontSize: 14px, lineHeight: 20px, fontWeight: '500' }
  badge:        { fontSize: 12px, lineHeight: 16px, fontWeight: '500' }
rounded:
  card: 12px
  control: 8px
  badge: 999px
spacing:
  unit: 4px
  card-padding: 24px
  card-gap: 24px
  section-gap: 40px
  field-gap: 16px
  table-row: 44px
  max-width: 1280px
---

# Design System: OPTIDOSE Analytics

> **Update (Nov 2026): light content, dark sidebar.** The content area is **white** (`#FFFFFF`) with
> navy text (`#0F1B2D`, secondary `#556479`). Cards are white with a 1px `#E3E8EF` border and a very
> soft shadow (`.glass` in `globals.css`); inner wells use `#F5F7FA`. The accent is **deep cyan
> `#0E7490`** (white text on it), with bright cyan `#2FD3F5` used only inside the dark navy sidebar
> (`#0B1526`). Status colours are darkened for white: on target `#15803D`, overdosed `#DC2626`,
> underdosed `#C2410C`, over-treat `#7C3AED`, neutral `#64748B`. **No neon glows**, no glowing text.
> The shell is a 248px labelled sidebar with a faint line-art oilfield skyline at its foot; the
> overview leads with icon-tile KPI cards, an attention banner built only from computed Dose Check
> results, and an injection-points table with a point detail panel (an interactive map comes later).
> Where this note and the sections below disagree on colour, glow or surfaces, this note wins.

This file is the source of truth for colour, type, spacing and components. Do not invent new styles.
The direction replaces the earlier amber "control room" look. `app/globals.css` and `app/layout.tsx`
still hold the old tokens and fonts; they get updated to the values here when UI work starts.

## 1. Direction
Modern, intelligent and sophisticated: the feel of high-end enterprise analytics and engineering
software, not a plant console.

- **Minimal, not empty.** Few elements per screen, but each one is rich and purposeful: a KPI card
  carries its figure, unit, spec comparison and a status, not just a number.
- **Technical, not old-fashioned.** No heavy borders and no cluttered grids. Structure comes from
  spacing, surface tone and alignment. Hairlines are used only where they separate data.
- **Calm and easy on the eyes.** Dark navy, never pure black. Soft white text, never pure white.
  Generous spacing and soft contrast.
- **Structured and precise.** Clear hierarchy, aligned grids, every number exact and paired with
  its unit.
- **Colour has jobs.** Blue means action or highlight. Status colours mean status and nothing
  else. Everything else is navy and blue-grey.

## 2. Colour tokens

### Surfaces
| Token | Value | Use |
|---|---|---|
| `background` | `#0A1220` | Page background (dark navy) |
| `surface` | `#0F1A2C` | Cards and panels |
| `surface-raised` | `#15233A` | Inputs, inner wells, table-row hover, the secondary button |
| `surface-overlay` | `#1B2B45` | Popovers, tooltips, menus |
| `hairline` | `#1E2D45` | Table row dividers, divider lines inside a card |
| `hairline-strong` | `#2A3D5C` | Decorative outlines only (never the only edge of a control) |
| `input-border` | `#5A6F91` | Input borders (3:1 against the input fill, WCAG 1.4.11) |

Cards have **no border and no shadow**: the tone step from `background` to `surface` is enough.

### Text
| Token | Value | Use |
|---|---|---|
| `text-primary` | `#E6ECF5` | Figures, titles, body (soft white) |
| `text-secondary` | `#9AABC4` | Labels, units, captions, table headers (blue-grey) |
| `text-tertiary` | `#8395B2` | Axis ticks, helper text, footer. Passes 4.5:1 on every surface up to `surface-overlay`; still never for anything you must read to act |

### Accent (one blue)
| Token | Value | Use |
|---|---|---|
| `primary` | `#4C8DFF` | Primary buttons, links, active nav, focus ring, the main chart series, the recommended dose |
| `primary-hover` / `primary-pressed` | `#6BA1FF` / `#4482F0` | Button states (both keep `on-primary` text above 4.5:1) |
| `on-primary` | `#08101D` | Text on a blue fill |
| `primary-soft` | `rgba(76,141,255,0.14)` | The sweet-spot band, selected row, the Illustrative data banner |

### Chart blues
`chart-1 #4C8DFF` (main series) · `chart-2 #8DB8FF` (second) · `chart-3 #3F6FD1` (third) ·
`chart-4 #BFD6FF` (fourth) · `chart-5 #7A8BA8` (baseline / "before", neutral).
Every series and meaningful mark keeps at least 3:1 against `surface` and inside the sweet-spot band.
Gridlines `chart-grid rgba(154,171,196,0.08)`. Spec limit line `chart-spec #C9D4E5`.

### Status (sparingly, status only)
| Token | Value | Status |
|---|---|---|
| `status-on-target` | `#4FC08D` | On target, In spec |
| `status-overdosed` | `#EF6F6C` | Overdosed, Off spec |
| `status-underdosed` | `#F39A4E` | Underdosed |
| `status-overtreat` | `#A98BF5` | Over-treat (right side of the U-curve) |
| `status-neutral` | `#8395B2` | No data, Near limit, Pending |

Rules: a status colour shows up only in a status badge, a status dot, or a meter fill that shows
that status. Never use one for decoration, headings, buttons or chart series. Colour never carries
meaning alone: the status word is always written out.

## 3. Typography
- **One family: Inter** (via `next/font/google`, weights 400/500/600). No monospace.
- **All numbers use `font-variant-numeric: tabular-nums`** (Tailwind `tabular-nums`) so columns
  and changing figures line up.
- **Hero figure** 44/48, 600, tracking -0.02em: at most one per screen (KD/year saving).
- **KPI figure** 32/36, 600: KPI cards (ppm, BS&W, salt, cost per 1,000 bbl).
- **Metric** 20/28, 500: figures in output panels and card wells.
- **Page title** 24/32, 600. **Section/card title** 15/22, 600. **Body** 14/22.
  **Label** 13/18, 500, `text-secondary`. **Caption** 12/16, `text-secondary`.
- **Sentence case everywhere.** No uppercase labels, no letter-spaced headings.
- **Units:** the unit follows the figure on the same baseline, in `unit` style (14px, 500,
  `text-secondary`), with a thin gap: `42.1 ppm`, `0.31 % vol`, `48,600 KD/yr`.
- **Precision:** ppm to 1 decimal, BS&W to 2 decimals (% vol), salt to 1 decimal (PTB), KD with
  thousands separators and no decimals. A spec comparison is written next to the value:
  `0.31 % vol` · `spec < 0.50`.
- Minimum text size 12px.

## 4. Spacing and layout
- 4px base unit. Card padding 24px. Gap between cards 24px. Gap between page sections 40px.
  Gap between form fields 16px. Label to field 8px.
- Max content width 1280px, centred, 32px side padding (16px on mobile). 12-column grid.
- Left-align everything. Numbers right-aligned in tables. Edges of cards in a row line up exactly.
- Radius: cards 12px, inputs and buttons 8px, badges fully rounded.
- No shadows on cards. Popovers and tooltips may use one soft shadow: `0 8px 24px rgba(3,8,18,0.45)`.
- Motion: 150ms ease-out on hover and focus only. No count-up figures, no pulsing, no glows,
  no gradients.

## 5. Components
Picked from 21st.dev and restyled to the tokens above. We take the structure, not the original
colours, fonts or animation. Build them on shadcn/ui primitives (Card, Badge, Table, Input, Button,
shadcn charts).

### 5.1 KPI stat card (from 21st "Stat Card" by aadixc0de, with its `StatCardGroup`)
Structure kept: label on top → large figure with unit → one quiet line below; an optional
sparkline sits to the right of the figure; a group splits cards with a single hairline instead of
nesting cards.
Restyle:
- `surface` card, 24px padding, 12px radius, no shadow. In a group, one `surface` block with
  1px `hairline` dividers between cells.
- Label 13px `text-secondary`. Figure in `kpi-figure` (or `hero-figure` for the KD/yr saving),
  unit in `unit` style.
- Sparkline: 1.5px `chart-1` line, no area fill or a 10% fill, last point as a 4px dot.
- Delta line: arrow + signed value + period in `text-secondary`. Deltas are **not** coloured;
  status lives in the badge.
- No count-up animation (drop the original's streaming/rolling behaviour).

OPTIDOSE uses:
- **Potential saving:** hero figure `48,600 KD/yr`, a confidence badge (`High confidence`,
  neutral styling), caption `from 4 recommendations`.
- **BS&W vs spec:** `0.31 % vol`, caption `spec < 0.50 % vol`, a thin spec meter (below) and a
  status badge (`In spec` / `Off spec`).
- The saving card and the BS&W and salt cards always sit in the **same group**, side by side
  (savings always shown with quality). Saving cards say `Achieved` or `Potential`; a potential
  saving always carries its confidence badge.
- **Product comparison** (Vendors page): products are ranked and labelled by
  `KD per 1,000 bbl treated to spec`, never by price per litre.

**Spec meter:** 4px track in `surface-raised`, fill in the status colour for the value as a share
of the spec limit, a 1px `chart-spec` tick at the limit, and `0` and the limit as 12px captions.

### 5.2 Status badge (from 21st "Status" by diceui)
Structure kept: pill with a small leading dot and a text label.
Restyle:
- Fully rounded, height 24px, padding 0 10px, `badge` text. Fill = status colour at 12% opacity,
  dot 6px solid status colour, text = status colour. No border. **No pulse.**
- Labels (fixed wording): `On target` (green) · `Overdosed` (red) · `Underdosed` (orange) ·
  `Over-treat` (purple) · `In spec` (green) · `Off spec` (red) · `Near limit` (neutral) ·
  `No data` (neutral).
- Confidence badges (`High`, `Medium`, `Low confidence`) use the neutral style, never a status colour.

### 5.3 Injection-points table (from 21st "Table" by halaska-studio)
Structure kept: plain header row, body rows with hover highlight, rich cells (badges).
Restyle:
- Sits inside a `surface` card with its title row (title + one-line caption + optional action).
- No vertical lines, no zebra stripes, no outer border. 1px `hairline` between rows only.
- Rows 44px. Header 12px, 500, `text-secondary`, sentence case, units in the header:
  `Current (ppm)`, `Recommended (ppm)`, `BS&W (% vol)`, `Saving (KD/yr)`.
- Point ID and name left-aligned (ID 500 `text-primary`, name `text-secondary` under or beside it).
  All numbers right-aligned, `tabular-nums`.
- Current → recommended: show the recommended figure in `text-primary` with a small
  `text-secondary` delta (`↓ 14.0`).
- Every row shows BS&W and salt next to its saving, each with an `In spec` / `Off spec` / `No data`
  badge against the limits from settings. Quality figures are labelled `Measured` (lab result) or
  `Predicted` (from the curve).
- Savings are labelled `Achieved` (completed tests/trials only) or `Potential` (recommendation,
  always with a confidence badge). If BS&W or salt is missing, the row shows `No data` and no saving
  or "to spec" claim.
- Status badge in the last column. Row hover = `surface-raised`. Selected row = `primary-soft`.
- No checkboxes, column menus or pagination (there are only a handful of points).

### 5.4 Feature page: input panel / output panel (from 21st "Calculator Widget" by aadixc0de)
Structure kept: input fields on one side, the result updating on the other, a breakdown under
the result.
Restyle and layout:
- Title row: page title, one-line purpose in `text-secondary`, **Load sample** (secondary button)
  and the main action (primary button) on the right.
- Two columns on desktop: **Input panel 5/12** | **Output panel 7/12**, 24px gap. Both `surface` cards.
- **Input panel:** card title `Inputs`. Fields stacked or in a 2-column grid, 16px apart.
  Label above (13px, 500, `text-secondary`). Input: 40px tall, `surface-raised` fill,
  1px `input-border` border, 8px radius, `tabular-nums` value, unit as a suffix inside the
  field on the right in `text-secondary` (`L/day`, `bbl/day`, `% vol`, `PTB`, `KD/L`).
  Focus: 2px `primary` ring, no glow. Spec limits in their own small group under a hairline.
  The formula sits in a `surface-raised` well with 12px caption text, e.g.
  `Dose (ppm) = demulsifier rate ÷ wet-crude rate × 1,000,000`.
- **Output panel:** card title `Result`. Leads with up to 3 key figures in one row (`metric` or
  `kpi-figure`), each with label and unit, then the status badge and a one-line plain-language
  verdict, then quality (BS&W and salt vs spec with spec meters), then savings with confidence,
  then a detail table or chart, then a **Why** section (AI explanation from computed results
  only) ending with `Engineer approval required` in `text-secondary`.
- **Empty state** before input: the output card shows one quiet line,
  `Enter values or load a sample to see the result.`, plus the Load sample button.
- Below `lg`, the input panel stacks above the output panel.

### 5.5 Chart card (from 21st "Chart" by ebnsina; plot drawn with shadcn charts / Recharts)
Structure kept: card with a title and **a one-line takeaway** above the plot, space reserved so
nothing shifts.
Restyle:
- `surface` card, 24px padding. Title in `section-title`, takeaway 14px `text-secondary`. The
  takeaway is built from computed values only (e.g. `Lowest dose that meets spec + margin: 38.0 ppm.`).
- Lines 1.5px, `chart-1` first; further series in `chart-2`, `chart-3`, `chart-4`. "Before" or
  baseline series in `chart-5`. Data points 3px dots; no area fill, or 8% at most.
- Gridlines: horizontal only, 1px `chart-grid`. No vertical grid, no axis lines, no tick marks.
- Axis ticks 12px `text-tertiary`, `tabular-nums`, with the unit in the axis title
  (`Dose (ppm)`, `BS&W (% vol)`).
- **Spec limit:** 1.5px dashed line (`4 4`) in `chart-spec`, labelled at the right end
  `Spec 0.50 % vol` in 12px `text-secondary`.
- **Sweet spot:** a vertical band filled with `primary-soft`, edges as 1px `primary` at 40%
  opacity, labelled `Sweet spot` at the top in 12px `primary-hover` (for contrast on the band).
- **Recommended dose:** a 1.5px solid `primary` vertical line with a 6px `primary` dot where it
  meets the curve and the value label (`38.0 ppm`).
- Under-treat / over-treat regions of the U-curve are labelled with text in `text-tertiary`;
  they are not tinted.
- Tooltip: `surface-overlay`, 8px radius, soft shadow, values with units, `tabular-nums`.
- Legend only when there are 2+ series: small 8px dots + label, top right.
- No chart entrance animation.

### 5.6 Buttons
- Height 40px, 8px radius, 14px 500 sentence case, 16px horizontal padding.
- **Primary:** `primary` fill, `on-primary` text; hover `primary-hover`, pressed `primary-pressed`.
  One primary button per panel.
- **Secondary:** `surface-raised` fill, `text-primary`, no border; hover `surface-overlay`.
- **Ghost:** transparent, `text-secondary`; hover `text-primary` on `surface-raised`.
- Focus: 2px `primary` ring offset 2px from `background`.

### 5.7 App frame
- **Illustrative data banner:** full width, 32px, `primary-soft` fill, 13px 500 `text-primary`
  text: `Illustrative data: all figures are sample values.` with a 6px `primary` dot. Always visible.
- **Header:** 64px, `background`, a 1px `hairline` underneath. Wordmark `OPTIDOSE` (Inter 600,
  16px, tracking 0.02em) with a small `primary` mark. Nav on the right: Dashboard, Dose Check,
  Sweet Spot, Vendors, Lab Reader, at 14px 500 `text-secondary`. Active item: `text-primary` with a
  2px `primary` underline.
- **Footer line** (12px `text-tertiary`): `OPTIDOSE recommends; engineers approve. Nothing controls pumps.`

## 6. Page layouts
- **Dashboard:** title row (centre name, `6 injection points · last lab results <date>`, Load sample)
  → KPI group (Potential saving as the hero, BS&W vs spec, Salt vs spec, Achieved saving)
  → injection-points table (5.3) → one chart card (BS&W 30-day trend against spec).
- **Feature pages:** title row → input panel 5/12 | output panel 7/12 (5.4).
- Below `lg`: KPI group goes 2×2 then one column; tables scroll inside their card, never the page.
  Buttons and inputs stay at least 40px tall.

## 7. Do not use
- No pure black (`#000`) or pure white (`#FFF`).
- No heavy or double borders, no boxed cells, no zebra stripes, no card shadows.
- No uppercase or letter-spaced labels, no monospace type.
- No gradients, glows, pulsing dots, count-up numbers or animated icons.
- No status colours outside status. No second accent colour.
- No "telemetry", "real-time", "live", "SCADA", "sync" wording. OPTIDOSE uses lab results only.
- No user avatar or login UI (no logins). No made-up figures (USD conversions, ROI %, "converged in
  N iterations"). Show only computed values.
