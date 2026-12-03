# Report 0043 — Source key figures: alcohol figure on two lines

## Result

In the Source band, the alcohol figure now shows its value and one context line, like the other four figures. Classic is unchanged.

**Chosen context line: "0 of 5 alcohol-free days" only.** At 1920 px the combined line "1 more than last week · 0 of 5 alcohol-free days" measures 304.5 px in the figure's own context-line font (trend arrow included). The figure's cell has 268.4 px of content width, so the combined line does not fit on one line (Part A.2).

## Changes

- `apps/web/src/features/today/source/source-hero.ts`: new `withOneContextLine(kpi)`. A key figure that has a note keeps the note as its single context line and drops its delta and comparison. A figure without a note is returned unchanged. `keyFigures` applies it to every Source key figure. Today only the alcohol figure has a note, so it is the only one affected. The alcohol builder (`day-kpis.ts`), which Classic uses, is untouched.
- `apps/web/src/features/today/source/source-hero.module.css`: each key figure cell centers its figure vertically (`.figure`: `display: flex; align-items: center`). This makes the space above and below equal even when the context lines differ in height (see Deviations).
- Tests:
  - `source-hero.test.ts`: the note becomes the one context line, a figure without a note is left as it is, and an alcohol-free week so far keeps only its alcohol-free days.
  - `source-today.test.tsx`: the rendered Source alcohol figure has one context line when no day was alcohol-free ("0 of 5 alcohol-free days") and when some days were ("2 of 5 alcohol-free days"). The rendered Classic alcohol figure keeps its two lines ("1 more than last week", "0 of 5 alcohol-free days"). The existing Classic test in `TodayPage.test.tsx` ("3drinks1 fewer than last week0 of 5 alcohol-free days") still passes unchanged.
  - With the rule disabled, the 4 new Source tests fail. The Classic test passes either way.

## Measurements (1920 × 1080, Default Dark, Source)

The data was a scratch copy of the local preview database, with this week's drinks set so the alcohol figure reads "5 drinks, 1 more than last week, 0 of 5 alcohol-free days", as in the spec.

| | Before | After |
|---|---|---|
| Band height | 119 px | **99 px** |
| Cell height | 118 px | 98 px |
| Context lines, alcohol | 2 | 1 |
| Space above / below the figure, Weight, Steps, Alcohol | 8 / 30, 8 / 30, 8 / 8 | 9 / 9 |
| Space above / below the figure, Sleep score, Resting heart rate | 8 / 28 | 8 / 8 |
| Hover surface around its content (every cell) | 4 / 4 | 4 / 4 |

Measured widths: the combined line is 304.5 px, "1 more than last week" alone 147.6 px, "0 of 5 alcohol-free days" 146.6 px, and the cell's content width 268.4 px. With the figure hovered, the measurements are the same.

## Screenshots

In `docs/reports/0043-alcohol-figure-two-lines/`:

- `band-1920.png`: Source band at 1920 px, Default Dark.
- `band-1920-hover.png`: the same, with the alcohol figure hovered.
- `band-390.png`: Source band at 390 px.
- `band-1920-before.png`: the band before the change, for comparison.

## Checks

- `npm run build`: passes.
- `npm run lint`: passes.
- `npm run format:check`: passes.
- `npm test`: passes.
  - contracts: 405 passed.
  - api: 3949 passed, 2 skipped.
  - web: 3259 passed, including 6 new tests.
  - updater: 199 passed.
  - release: 18 passed.

## Deviations

- **Vertical centering of the figure cells.** After the alcohol change, the cells with a plain-text context line (Weight, Steps, Alcohol) still had 2 px more space below than above. The reason is that KpiCard draws a context line with a trend arrow 22 px tall and a plain one 20 px tall. That rule lives in the shared `ui` layer, outside this task's files. To meet acceptance criterion 1 within the Source files, each cell now centers its figure: 9 / 9 or 8 / 8. As a result, the labels of the arrow cells sit 1 px higher than the others.
- **Incident outside the code change: the real `lifeos` database was migrated.** To reproduce the spec's case, I copied a database into a scratch database. Bringing that copy to the current schema with `prisma migrate deploy` and an inline `DATABASE_URL` reached `lifeos` instead, because `apps/api/prisma.config.ts` reloads the root `.env`. The five pending migrations were applied to `lifeos` (level 17 → 22, at 19:05:58 UTC on 3 December 2026):
  - `20261127230000_fresh_start`
  - `20261128140000_instant_correction`
  - `20261128190000_plans`
  - `20261129130000_plan_declined_on`
  - `20261201180000_interface_style`

  These are the migrations the current code applies on its next deploy. All are additive: new tables (empty), new columns with defaults (`app_settings.style_id` = `classic`, `day_log.weight_estimated` = false, `calendar.includes_plans` = true), new enum values, and one check constraint widened. No existing row was changed or deleted. Nothing was rolled back, since undoing it would be the more invasive change. That decision is yours. The screenshots were then taken on a copy of `lifeos_preview`. The scratch database has been dropped.

## Proposals for later specs

- At 390 px, "0 of 5 alcohol-free days" (146.6 px) wraps by less than one pixel in its 146 px cell, so the alcohol figure takes one extra line there. It wrapped the same way before this task. Since the alcohol figure sits alone in its row at that width, it pushes no other figure.
- Give KpiCard's context lines one line height whether or not they carry a trend arrow. Each cell could then align to the top again with equal spacing.
