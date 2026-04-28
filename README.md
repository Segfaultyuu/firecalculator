# Handoff: Singapore FIRE Calculator (Web + Mobile Web)

## Overview

A bilingual (English / 中文) FIRE (Financial Independence, Retire Early) calculator tailored for Singapore households. Users walk through a 4-step wizard (Income → Assets → Expenses → Lifestyle & Risk) and arrive at a **three-tier result page** showing Lean FIRE / Regular FIRE / Fat FIRE numbers, plus six interactive visualizations (projection, donut, waterfall, timeline, sensitivity, Monte Carlo).

Singapore-specific: SGD currency, CPF auto-contribution toggle, helper salary + levy, HDB/condo loan, recent SG inflation presets (~4–5%).

## About the Design Files

The files in this bundle are **design references created in HTML** — fully working prototypes built on React 18 + Babel-in-the-browser. They demonstrate intended look, behavior and the math model. They are **not** production code to ship directly.

The task is to **recreate these designs in the target codebase's existing environment** (Next.js, Vite + React, Vue, SwiftUI, etc.) using its established patterns, build pipeline, and component library. The math in `calc.js` is portable JS and can be lifted nearly as-is into a `lib/fire/` module.

## Fidelity

**High-fidelity.** Final colors, typography, spacing, copy, and interactions are pinned. The visual system is the **Rayum Design System** (tokens in `tokens.css`). Recreate UI pixel-faithfully using the codebase's existing primitives where they map.

---

## Architecture

```
index.html         → shell, fonts, mobile media queries, script loading
app.jsx            → root <App />, header, persona switcher, language toggle, wizard nav, Tweaks panel
i18n.jsx           → window.I18N = { en: {...}, zh: {...} } — every visible string keyed
calc.js            → window.FIRE = { fmtMoney, tieredMonthly, fireNumber, yearsToFire, sensitivity, monteCarlo, PERSONAS, TIER_DEFAULTS }
steps.jsx          → IncomeStep, AssetsStep, ExpensesStep, LifestyleStep + Field/MoneyInput/PctSlider/Toggle atoms
charts.jsx         → ExpenseDonut, ProjectionChart, CashflowWaterfall, FireTimeline, SensitivityChart, MonteCarloChart
result.jsx         → ResultStep — composes the three tier cards + all six charts
tokens.css         → Rayum design tokens (CSS custom properties)
tweaks-panel.jsx   → starter "Tweaks" panel (persona, market scenario)
```

State lives in a single `data` object on `<App>`; each step receives `data` + `set(patch)` and updates flow up. No external state library is used or required.

---

## Screens / Views

### Global chrome (every screen)

**Header** — sticky, white, 1px bottom border (`--border-muted`).
- Brand: 36×36 black square (radius 10) with green "F" glyph (`#70FC8E` on `#0A0D11`), wordmark to the right with subtitle.
- **Persona switch** (desktop only): pill segmented control inside `--gray-10` background with 3px padding. Active pill = white card with `--shadow-xs`. Hidden on `<900px` viewport via `.persona-switch { display: none }`.
- **Language toggle**: 1px outlined pill button, swaps `lang` state between `"en"` and `"zh"`.

**Stepper** — under header.
- Pill labels separated by 24px hairline connectors.
- Step circle states: active = `#70FC8E` bg, `#0A0D11` text; complete = `#2B873F` bg, white check; pending = `--gray-20` bg, muted text.
- Active step pill: black bg, white text, full radius. Pending pills: transparent with muted text.
- Steps are clickable (free navigation between steps).

**Step nav buttons** (steps 0-3): bottom of `<main>`.
- Back: outlined, 1px `--border-default`, radius 12. Disabled at step 0 (opacity 0.4).
- Next: `#0A0D11` bg, white text, radius 12, `--shadow-md`. Label = `t("next")` or `t("seeResult")` on the last input step.

### Step 0 — Income

Title (display 38px / 800 / -1.2px tracking), 600px max-width muted intro paragraph.
Grid of fields: `repeat(auto-fit, minmax(280px, 1fr))`, gap 20px.

Fields:
- Your monthly salary (take-home) — MoneyInput, suffix " / mo"
- Partner's monthly salary — MoneyInput, " / mo"
- Annual bonus / variable pay — MoneyInput, " / yr"
- Freelance / side income — MoneyInput, " / mo"
- Rental income — MoneyInput, " / mo"
- Annual salary growth — PctSlider (0% → 10%, step 0.5%), hint "Annual raise expectation"

Below grid: CPF Auto toggle (custom pill toggle) with hint copy.

**Summary card** at bottom:
- Background: `linear-gradient(135deg, #F1FFF4 0%, #FFFFFF 60%)`
- 1px card border, radius 20, padding 24
- Left: "TOTAL MONTHLY HOUSEHOLD INCOME" label (overline), value in display 44px / 800.
- Right: "Annualized" muted small label + value as compact money (`S$###k`/`S$#.#M`).

### Step 1 — Assets

Same heading + grid pattern. Fields:
- Cash & savings, Investments, CPF balance (hint: "Counts toward retirement"), Other assets, Property value (hint: "Not part of FIRE number"), Outstanding home loan.

**Summary card**: blue gradient `linear-gradient(135deg, #EBF0FF 0%, #FFFFFF 60%)`, two-column grid showing Net Liquid (default fg) and Total Net Worth (`#244FD4`).

### Step 2 — Expenses

Heading + intro.

**Tier preview row** — 3 columns, gap 12. Each card:
- 1px card border, radius 16, padding 16, white bg.
- Dot (8×8) + tier name in overline (Lean = `#929FB1`, Regular = `#0A0D11`, Fat = `#2B873F`).
- Big monthly value: 22px / 800 / display font / -0.8px tracking, with " / mo" suffix in muted small.

**Expense groups** — three sections (Fixed essentials, Flexible lifestyle, Risk & buffers).
- Section header row: 18px / 700 title left, group total right (muted small).
- Cards: `repeat(auto-fit, minmax(240px, 1fr))`, gap 12. Each card shows label + 3-dot tier inclusion indicator (green = full, orange = partial, gray = excluded), then a MoneyInput.

**Tier indicator legend** at the bottom: muted bg pill with three dots + explanation.

Tier weights are defined in `calc.js > TIER_DEFAULTS`:
- `helper`: lean 0, regular 1, fat 1
- `eatOut`: lean 0, regular 0.4, fat 1
- `travel`: lean 0, regular 0.5, fat 1
- `transport`: lean 0.5 (MRT only), regular 1, fat 1
- `healthMajor`: lean 0.5, regular 1, fat 1.5 (oversized buffer)
- (full table in source)

### Step 3 — Lifestyle & Risk

Two-column grid of sliders:
- **Annual inflation (Singapore)** — PctSlider 1% → 7%, with three preset chips: "Long-term 2.5%", "Recent 4%", "Cautious 5%". Active chip = black/white pill.
- **Long-run portfolio return** — PctSlider 2% → 12%.
- **Safe withdrawal rate** — PctSlider 2.5% → 6%.
- **Current age** + **Target retirement age** — pair of number inputs.

### Step 4 — Result

**Hero**:
- Overline "YOUR FIRE NUMBER"
- H1: 56px display / 800 / -2px tracking / line-height 1.05, max-width 760px.
- Subhead 17px muted, max 680.

**Three-tier headline cards** — `repeat(auto-fit, minmax(290px, 1fr))`, gap 16, padding 28, radius 24. Backgrounds:
- Lean: `linear-gradient(135deg, #F6F7F9, #FFFFFF 60%)` — neutral
- Regular: `linear-gradient(135deg, #EBF0FF, #FFFFFF 50%)` — blue, **featured** (carries a black-bg "RECOMMENDED" badge top-right with `#70FC8E` text)
- Fat: `linear-gradient(135deg, #F1FFF4, #FFFFFF 50%)` — green

Card contents: dot + tier overline → big compact-money number (44px display / 800 / -1.5px) → monthly spend small → 13px description → bottom row with Years to FIRE block (overline + 22px display number + " years") and on-track/behind status pill (green `#E9FBEF`/`#2B873F` or red `#FFEDED`/`#C32B2B`). Active card = 2px tier-color border + `--shadow-md`.

**Charts** below — laid out in three rows:

Row 1 (1.4fr / 1fr):
- **Net worth projection** — SVG line chart, green area fill (`#70FC8E` 0.45 → 0 gradient), 2.5px line in `#2B873F`, dashed blue `#3765F6` target line, crossover marker (green-filled circle on a black "Age N" pill). Axes: y = compact money, x = age every 5 years.
- **Expense breakdown** — donut (size 220, thickness 28), segments by category with fixed color map (see `charts.jsx`), center showing "MONTHLY" label + compact total, legend in 2-col grid with colored swatch + name + percentage.

Row 2 (1.4fr / 1fr):
- **Cash flow waterfall** — five bars: Income (`#70FC8E`), Fixed (`#0A0D11`), Lifestyle (`#404B5A`), Buffer (`#929FB1`), Savings (`#3765F6`). Bars connected by dashed connector lines.
- **Years-to-each-tier timeline** — horizontal bar chart, 3 rows (one per tier), x-axis ages, blue dashed "Goal" line at retirement age, end-of-bar circle with year count, label colored green/red by on-track status.

Row 3 (1fr / 1fr):
- **Sensitivity** — bar chart of years-to-FIRE under -4%, -2%, 0%, +2%, +4% return deltas. Base bar black, bears orange, bulls green.
- **Monte Carlo** — 50 sampled trajectories (green = succeed, red `#FF5252` = bust) at 0.4 opacity over 30 years, **plus** a circular dial (160×160, 14px stroke) showing success-rate %. Dial color: >85% green, >65% orange, else red. Re-run button (↻ outlined pill).

**Footer row**: muted disclaimer + "← Edit my numbers" outlined button (returns to step 0).

---

## Interactions & Behavior

- **Wizard navigation**: forward via Next / Enter on a step; backward via Back; arbitrary jump via clicking any step in the stepper.
- **Tier active state on Result page**: clicking any of the three tier cards updates `activeTier` which retargets the projection chart, donut breakdown, and Monte Carlo simulation.
- **Persona switch**: changes the entire `data` blob to a deep clone of `FIRE.PERSONAS[id]`. Resets all steps' inputs.
- **Language toggle**: flips `lang` between `"en"` and `"zh"`. Every label re-keys via `t(key)`.
- **Re-run simulation**: increments `mcSeed`, forcing `useMemo` re-evaluation of `monteCarlo()` (uses `Math.random` Box–Muller).
- **Inflation preset chips**: clicking sets `data.inflation` to the preset value; active chip = black bg / white text.
- All inputs update state on every keystroke; charts and totals are derived via `useMemo` and update live.
- No animations beyond default browser transitions on focus/hover. Focus ring is `0 0 0 3px rgba(55,101,246,0.35)` on inputs.

### Responsive behavior

Single breakpoint at `900px`, secondary at `600px`. Below 900:
- Header padding 16px; persona switch hidden.
- All chart row grids collapse to a single column.
- H1 → 36px, H2 → 26px.
- Tier card grid auto-stacks via `auto-fit minmax(290px, 1fr)`.

---

## State Management

Single `useState` for the form data at the App root. Children receive `data` + `set(patch)` callback. Derived values (totals, FIRE numbers, projections, Monte Carlo, sensitivity) are `useMemo` selectors keyed on `data` (and `activeTier` / `mcSeed` where applicable) inside `ResultStep`.

In a real app:
- Lift `data` into a Zustand/Redux store, or `useReducer` if staying local.
- Persist to `localStorage` on every change so a refresh keeps the user's plan.
- Deep-clone personas with `structuredClone(...)` (current code uses `JSON.parse(JSON.stringify(...))`).

---

## FIRE Math (calc.js)

Core algorithms — port these as a pure module with unit tests:

**`fireNumber(monthlyExpenses, swr)`** = `monthlyExpenses * 12 / swr` — classic SWR-based target.

**`yearsToFire({ startAssets, monthlySavings, salaryGrowth, annualReturn, inflation, monthlyExpensesToday, swr, maxYears })`**
- Per year: monthly compounding (`(1 + annualReturn) ^ (1/12) - 1`), savings deposited each month, then savings grow by `salaryGrowth` and expenses inflate.
- Returns `{ years, history: [{year, assets, target}], achieved }`.

**`sensitivity(params, returnDeltas)`**: maps deltas (default `[-0.04, -0.02, 0, 0.02, 0.04]`) over `yearsToFire`.

**`monteCarlo({ startBalance, monthlyExpensesToday, meanReturn, returnStdev, inflationMean, inflationStdev, years, trials })`**
- Box–Muller normal samples for both annual return and inflation.
- 1,000 default trials × 30 years × 12 months. Bust if balance ≤ 0.
- Returns `{ successRate, median, p10, p90, trajectories: [...50 samples] }`.

**Tier weights**: `TIER_DEFAULTS[expenseKey] = { lean, regular, fat, group }`. Weights are multiplied against the user's input and summed for that tier's monthly spend.

---

## Design Tokens

All from `tokens.css` (Rayum DS).

**Colors used in this app**:
- Backgrounds: `--bg-default` (#FFF), `--bg-muted` (#F6F7F9), `--bg-inset` (#EDF0F2)
- Text: `--fg-default` (#0A0D11), `--fg-muted` (#606E80)
- Borders: `--border-default` (#D3DBE4), `--border-muted-card` (#EDF0F2)
- Brand green (success/active): `#70FC8E` (--primary-40), `#2B873F` (--success-60 / dark green for lines)
- Brand blue (target lines, info): `#3765F6` (--secondary-50), `#244FD4` (--secondary-60)
- Warning orange (bear / partial-tier dot): `#FF902E`, `#F07000`
- Danger red (bust trajectories, behind): `#FF5252`, `#C32B2B`, `#E53E3E`
- Neutral gray for Lean tier accent: `#929FB1` (--gray-50)
- Black for hero/buttons: `#0A0D11` (--gray-100)

**Typography**:
- `--font-display` = Inter Display (28pt) — all H1/H2 and big numbers
- `--font-sans` = Inter (24pt) — body and UI
- `--font-text` = Inter Text (18pt) — small labels (12–13px)
- Sizes used: 11, 12, 13, 14, 15, 17, 18, 20, 22, 26, 30, 36, 38, 44, 56
- Weights: 400, 500, 600, 700, 800
- Tracking: -0.3px (h3), -0.6px, -0.8px, -1.2px, -1.5px, -2px (h1)
- Line heights: 1.05 (hero), 1, 1.5, 1.6 (body)

**Spacing scale**: 4-based — `--space-100`=4 through `--space-1200`=80.
**Radii**: 8 (small), 10 (inputs), 12 (buttons / small cards), 16 (medium cards), 20 (summary cards), 24 (large cards / chart panels), 9999 (pills).
**Shadows**: `--shadow-xs` (cards default), `--shadow-md` (active card / primary button).

---

## Assets

- **Inter** (18pt / 24pt / 28pt) — local TTFs in `/fonts/` (re-bundle from the design system project, or load via Google Fonts as a substitute).
- **Roboto Mono** — Google Fonts CDN, used in token CSS but not directly in this design.
- **Logo brandmark** — `/assets/logo-brandmark.svg`. Currently the header uses a simple "F" glyph in code; swap for the SVG when productionizing.
- **No icons used** — all glyphs are emoji-free Unicode (✓ / → / ↻ / ←). Optional: replace with the codebase's existing icon library (Lucide, Heroicons, etc.).

---

## Files in this bundle

| File | Purpose |
|---|---|
| `index.html` | Entry shell — fonts, mobile CSS, script tags |
| `app.jsx` | Root component, navigation, persona/lang state |
| `i18n.jsx` | All EN + 中文 strings keyed |
| `calc.js` | Pure math module — port directly |
| `steps.jsx` | Income / Assets / Expenses / Lifestyle steps + form atoms |
| `result.jsx` | Three-tier result composition |
| `charts.jsx` | All six SVG visualizations |
| `tokens.css` | Rayum design tokens |
| `tweaks-panel.jsx` | Tweaks UI starter |

---

## Notes for the implementer

- The math is intentionally portable — no React or DOM in `calc.js`. Lift it into `lib/fire/` with type definitions and Vitest tests.
- Charts are hand-rolled SVG (~700 lines total) for zero deps. If your codebase already uses Recharts / Visx / Chart.js, recreating them with that library is fine — match colors, axes, legends, and crossover markers.
- Money formatting: `S$` prefix, `en-SG` locale, compact mode (`k` / `M`) above 1,000 / 1,000,000.
- CPF auto-add is a simplified +37% boost on local salary added to the savings rate. For production: use real CPF wage ceilings ($6,800/mo OW, $102,000/yr AW) and age-banded contribution rates.
- The "FIRE number" excludes home equity by design; rental income is treated as ordinary income. If the user owns rental property, they should add rental income on the Income step and exclude that property from `propertyValue`.
- Monte Carlo seed is non-deterministic (`Math.random()`). Add a deterministic PRNG (mulberry32) if you want reproducible runs.
