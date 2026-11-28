# OPTIDOSE design system

One direction: **serious, industrial, dark, data-dense**. It should feel like a control-room console,
not a marketing site. Numbers are the hero. This file is the source of truth; do not invent new styles.

## Colour (dark only)
| Token | Value | Use |
|---|---|---|
| background | `#0B0F14` | page |
| card | `#111821` | panels |
| muted / secondary | `#18212C` | table header, input bg, hover |
| border | `#243140` | 1px panel and table lines |
| foreground | `#E6EDF3` | main text |
| muted-foreground | `#8B9AAB` | labels, units, captions |
| primary (amber) | `#F5A524` | primary buttons, active nav, key figure accents |
| primary-foreground | `#0B0F14` | text on amber |
| ok (green) | `#3FB950` | in spec / on target |
| warn (amber) | `#D29922` | caution / suspected |
| bad (red) | `#F85149` | out of spec / overdosed / underdosed |
| info (cyan) | `#39C5CF` | chart series, links |

Chart series order: cyan `#39C5CF`, amber `#F5A524`, violet `#A371F7`, green `#3FB950`.
Spec lines on charts: red dashed. Recommended dose: amber solid.

Status is never colour-only: always a text label too (e.g. "OVERDOSED").

## Typography
- Sans: IBM Plex Sans (400, 500, 600). Mono: IBM Plex Mono (400, 500) for every number, unit and code.
- All numbers use `font-mono tabular-nums`.
- Sizes: page title 20px/600; panel title 13px/600 uppercase, tracking 0.06em, muted-foreground;
  body 14px; labels 12px muted; key figure 28px mono 500.

## Spacing and shape
- 4px grid. Panel padding 16px. Gap between panels 16px. Dense tables: row height 32px.
- Radius 4px (sharp, industrial). No shadows; separation comes from 1px borders.
- Max content width 1280px, centred, 24px side padding (16px on mobile).

## Layout
- Top: thin amber "ILLUSTRATIVE DATA" banner on every page (full width, 28px, uppercase mono, dark text on amber).
- Header: wordmark "OPTIDOSE" (mono, 600, amber dot) left; nav right: Dose Check, Sweet Spot, Vendors, Lab Reader.
- Feature page: title + one-line purpose + "Load sample" button (primary) at top right.
  Then a two-column grid on desktop: **Input panel** (left, 5/12) and **Output panel** (right, 7/12). Stack on mobile.
- Output panel leads with key figures (big mono number + unit + label), then status badge, then detail table/chart.
- Savings figures always sit next to BS&W and salt vs spec.

## Components
shadcn/ui (base-nova) restyled with the tokens above: Button, Card, Input, Label, Table, Badge, Alert, Chart.
Badges: outlined, uppercase mono 11px, coloured border + text by status.
