---
name: OPTIDOSE Control Room
colors:
  background: '#0B0F14'
  on-background: '#E6EDF3'
  surface: '#0B0F14'
  surface-container-lowest: '#080B0F'
  surface-container-low: '#111821'
  surface-container: '#111821'
  surface-container-high: '#18212C'
  surface-container-highest: '#243140'
  on-surface: '#E6EDF3'
  on-surface-variant: '#8B9AAB'
  outline: '#8B9AAB'
  outline-variant: '#243140'
  primary: '#F5A524'
  on-primary: '#0B0F14'
  primary-container: '#F5A524'
  on-primary-container: '#0B0F14'
  secondary: '#39C5CF'
  on-secondary: '#0B0F14'
  tertiary: '#3FB950'
  on-tertiary: '#0B0F14'
  warning: '#D29922'
  error: '#F85149'
  on-error: '#0B0F14'
  chart-1: '#39C5CF'
  chart-2: '#F5A524'
  chart-3: '#A371F7'
  chart-4: '#3FB950'
  chart-5: '#8B9AAB'
typography:
  page-title:
    fontFamily: IBM Plex Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  panel-title:
    fontFamily: IBM Plex Mono
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.06em
  body:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: '0'
  label:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.04em
  badge:
    fontFamily: IBM Plex Mono
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.06em
  key-figure:
    fontFamily: IBM Plex Mono
    fontSize: 28px
    fontWeight: '500'
    lineHeight: 32px
    letterSpacing: -0.01em
  hero-figure:
    fontFamily: IBM Plex Mono
    fontSize: 36px
    fontWeight: '500'
    lineHeight: 40px
    letterSpacing: -0.02em
rounded:
  DEFAULT: 4px
spacing:
  unit: 4px
  panel-padding: 16px
  gap: 16px
  table-row: 32px
  max-width: 1280px
---

# Design System: OPTIDOSE Control Room
**Stitch project:** 9514944885575410449 (screens: "Gathering Centre GC-7" dashboard, "Dose Check Console" feature page)

This file is the source of truth for colour, type, spacing and layout. Do not invent new styles.
Tokens above match `app/globals.css`. Stitch's rendering used a near-equivalent Material palette;
where they differ, the values in this file win.

## 1. Visual Theme & Atmosphere
A dark, serious control-room console for oil-field engineers. Near-black blue-grey surfaces, hairline
borders and a single amber accent make it feel like plant instrumentation, not a marketing site.
It is dense on purpose: many small labelled panels, uppercase mono labels and large mono numbers
that you can read at a glance.

Numbers are the hero. Every figure is mono with tabular digits, the unit sits beside it in smaller
muted text, and its status (in spec, overdosed, etc.) is always spelled out as a text badge. Colour
backs up meaning but never carries it alone. The mood is calm and exact: no gradients, glows or
decorative imagery.

## 2. Color Palette & Roles
### Primary Foundation
- **Control-room black** `#0B0F14`: page background.
- **Panel slate** `#111821`: cards and panels.
- **Raised slate** `#18212C`: table headers, inputs, inner key-figure wells, hover.
- **Hairline steel** `#243140`: every 1px border and divider.

### Accent & Interactive
- **Signal amber** `#F5A524`: primary buttons, active nav underline, the headline saving figure, the
  recommended-dose line on charts, the "Illustrative data" banner. Text on amber is `#0B0F14`.
- **Instrument cyan** `#39C5CF`: links, the first chart series, "suspected" status.

### Typography & Text Hierarchy
- **Console white** `#E6EDF3`: main text and figures.
- **Muted steel** `#8B9AAB`: labels, units, captions, table headers.

### Functional States
- **OK green** `#3FB950`: in spec, on target, achieved saving.
- **Caution amber** `#D29922`: near limit, low confidence.
- **Alarm red** `#F85149`: out of spec, overdosed, underdosed, spec lines on charts (dashed).
- Chart series order: cyan, amber, violet `#A371F7`, green.

## 3. Typography Rules
### Hierarchy & Weights
- **Sans: IBM Plex Sans** (400/500/600) for titles, body and point names. Technical and humanist.
- **Mono: IBM Plex Mono** (400/500/600) for every number, unit, label, badge and nav item. Always `tabular-nums`.
- Page title 20px/600 sans. Panel titles 13px/600 mono, uppercase, tracking 0.06em.
- Key figures 28px mono 500; the one hero figure per page (headline saving) 36px.
- Body 14px. Labels 12px mono uppercase muted. Badges 11px mono 600 uppercase.
- **Minimum size 11px.** Stitch used 9–10px captions; bump those to 11px in the app.

### Spacing Principles
- The unit follows the figure on the same baseline, one size smaller and muted (`42.1 ppm`).
- Uppercase is only for mono labels, badges and nav. Sentences stay sentence case.

## 4. Component Stylings
### Buttons
- Radius 4px. Primary: amber fill, dark text, mono uppercase 12px/600, tracking 0.06em. Hover: slightly lighter amber.
- Secondary/ghost: raised slate fill or transparent, 1px hairline border, console-white text.
- "Load sample" is a primary button in the page title row, top right, on every feature page.

### Cards & Panels
- Panel slate, 1px hairline border, radius 4px, 16px padding, **no shadows**.
- Panel header: mono uppercase title (with an optional small icon) and a 1px divider underneath.
- Key-figure tiles: raised slate well, small mono label on top, big mono number + unit, 1-line caption.
  An optional 2px left border in the status colour.

### Navigation
- Full-width amber **ILLUSTRATIVE DATA** banner, 28px, mono uppercase 11px, dark text. Always visible.
- Header: wordmark "OPTIDOSE" (sans 600, letter-spaced) with a small amber dot. Nav on the right:
  Dashboard, Dose Check, Sweet Spot, Vendors, Lab Reader. Mono uppercase 12px muted. The active item is
  console white with a 2px amber underline.

### Inputs & Forms
- Raised slate fill, 1px hairline border, radius 4px, mono 14px value. The unit sits inside the field on
  the right as a small mono uppercase tag (`L/DAY`, `BBL/DAY`, `%`, `KD/L`).
- Label above: mono uppercase 12px muted. Focus: 1px amber ring.
- Group related fields in a two-column grid. Spec limits go in their own inset sub-panel.
- Show the formula in a small inset note with a 2px amber left border.

### Status Badges
- Outlined, transparent fill, 1px border and text in the status colour, mono 11px uppercase, radius 4px.
- Labels: ON TARGET (green), OVERDOSED (red), UNDERDOSED (red), SUSPECTED (cyan), NO DATA (muted), IN SPEC (green), NEAR LIMIT (caution).

### Injection-Point Card (dashboard)
- 2px top border in the status colour. Header: mono point ID in amber, point name in sans, product name
  muted below, status badge on the right.
- Inset well with two halves: CURRENT DOSE | RECOMMENDED (both mono ppm), plus a delta arrow (↓ −14).
- BS&W and salt rows: value vs spec text plus a thin bar showing the value as a fraction of the spec
  limit, with a tick at the limit. The bar uses the status colour.
- Footer row: potential saving in KD/yr (amber), or "Optimised" (green) when on target.

### Savings + Quality Block
- The saving figure (amber hero number, KD/yr, confidence badge, "from N recommendations") always sits
  side by side with BS&W and salt vs spec, each with an IN SPEC badge and a spec bar.

### Tables and Charts
- Dense tables: 32px rows, mono numbers right-aligned, sans for names, raised-slate header row with mono
  uppercase muted headers, hairline row dividers, a status badge in the last column.
- Charts (shadcn/Recharts): cyan actual line with a faint area fill, red dashed spec line, amber solid
  recommended/trial marker, muted mono axis labels, hairline gridlines.

## 5. Layout Principles
### Grid & Structure
- Max content width 1280px, centred, 24px side padding (16px on mobile). 4px grid. 16px gaps.
- **Dashboard:** title row (centre name, "6 injection points · last lab results <date>", Load sample)
  → 4-tile KPI strip (Potential saving + quality block takes about 2/5; Achieved saving; Points on target; Cost per 1,000 bbl)
  → 3×2 injection-point card grid with a status legend → two columns: Recent lab results table | BS&W 30-day trend.
- **Feature page:** title + one-line purpose + Load sample (top right) → two columns:
  **Input panel 5/12** (left) | **Output panel 7/12** (right).
  The output leads with 3 key-figure tiles, then a status alert row, then quality (BS&W, salt vs spec),
  then the savings row with confidence, then a detail table, then a "Why" explanation box ending with
  "Engineer approval required".
- Footer line: "OPTIDOSE recommends; engineers approve. Nothing controls pumps."

### Whitespace Strategy
- Tight but regular: 16px inside panels, 12px between fields, 16px between panels, 24px between major rows.

### Alignment & Visual Balance
- Left-aligned everything. Numbers right-aligned in tables. One amber hero number per screen.

### Responsive Behavior & Touch
- Desktop-first. Below `lg`, columns stack (input panel above output). KPI strip goes to 2×2, then 1 column.
  The card grid goes to 2, then 1. Buttons and inputs are at least 36px tall.

## 6. Design System Notes for Stitch Generation
### Language to Use
"Dark industrial control-room console, data-dense, hairline borders, no shadows, mono tabular numbers,
uppercase mono labels, outlined status badges, single amber accent."

### Do Not Use (Stitch added these; they are wrong for this product)
- No "telemetry", "real-time", "live", "field bus", "SCADA", "latency" or "sync" labels, and no pulsing
  dots. OPTIDOSE uses **lab results only, no sensors**.
- No user avatar, user name or login UI (the app has no logins). No fake basin/site sidebar.
- No made-up extra figures (USD conversions, ROI %, "converged in N iterations"). Show only computed values.
- No glows, gradients or animated icons.

### Color References
Signal amber `#F5A524` · Instrument cyan `#39C5CF` · OK green `#3FB950` · Alarm red `#F85149` ·
Caution amber `#D29922` · Panel slate `#111821` · Hairline steel `#243140` · Muted steel `#8B9AAB`.

### Component Prompts
- "Injection-point card: amber mono ID, point name, product, outlined status badge, inset well with
  current vs recommended dose in ppm, BS&W and salt bars against the spec limit, saving in KD/yr."
- "KPI tile with a hero amber figure '48,600 KD/yr', a confidence badge, and beside it BS&W and salt vs
  spec with IN SPEC badges."
- "Two-column feature page: inputs panel (5/12) with unit-tagged fields and a Load sample button;
  output panel (7/12) leading with three mono key figures and a status badge."

### Incremental Iteration
Edit one panel at a time. After each change, check that the banner, status text labels and
savings-next-to-quality rule are still there.
