# Report 0057 — Atlas fixes: empty day list, XP line wording, long details

All three parts are done, and every acceptance criterion was checked in tests and in the running app.

## What changed

### Part A — Empty day list

- When nothing is left in the Atlas day list, its message is now one block that spans the whole list (`grid-column: 1 / -1`). Before, it sat in the first grid column, which is as wide as an icon. The block starts at the same left edge as the list header.
- The message is now a paragraph of the Atlas list itself, no longer the shared `ListNote`. The padding of `ListNote` would have pushed it in from the header. Its colour and font come from tokens, as `ListNote` uses.
- Under the message, a quiet link "Plan a routine" (`LinkButton`, like "All routines") opens the new routine form at `/routines?plan=new`. A new optional handler, `onPlanRoutine`, goes from `TodayRoute` through `TodayPage` to `TodayDayProps`. Classic and Source are unchanged.
- The header ("Monday · nothing to do") and "All routines" stay.

### Part B — XP line

On the Character page, `nextLevelLine` now says "<n> XP to Character level <next>". It reuses `CHARACTER_LEVEL`.

### Part C — Long details

The change applies only to the aligned layout. There, the detail no longer wraps (`flex-wrap: nowrap`), and its text is cut with an ellipsis (`overflow: hidden; text-overflow: ellipsis; white-space: nowrap`). The progress track keeps its place on the first line. The full text stays:

- on hover, through the `title` the detail already had;
- for screen readers, because the whole text stays in the page and only the display is cut.

In the stacked and folded layouts the detail still wraps.

## Tests

| File | Tests | What they cover |
|---|---|---|
| `apps/web/src/features/today/atlas/atlas-today.test.tsx` | 20 (3 new) | Empty day at 1167, 703 and 358 px: layout, the header text with "All routines", no list line, the message block alone in the list grid with column `1` to `-1`, and "Plan a routine" calling its handler |
| `apps/web/src/features/today/atlas/AtlasDayList.test.tsx` (new) | 4 | At 1000 px, with the longest demo detail ("2 episodes to go, 1 of 3 episodes · ends Sun 20 Dec"): the layout is aligned, the track sits in the detail after the text, there is no wrap, and the text has nowrap, hidden overflow and an ellipsis; the full text is in the `title` and in the text content; at 703 and 358 px the detail still wraps |
| `apps/web/src/app/routes.test.tsx` | 87 (1 new) | From an empty Atlas Today, "Plan a routine" goes to `/routines?plan=new` and the "New routine" dialog opens |
| `apps/web/src/features/milestones/character-view.test.ts` | 12 | XP line wording updated |
| `apps/web/src/features/milestones/CharacterPage.test.tsx` | 19 | XP line wording updated |

## Final checks (14 December 2026)

| Command | Result |
|---|---|
| `npm run build` | passed |
| `npm run lint` | passed |
| `npm run format:check` | passed |
| `npm run test` | passed. Contracts 451; API 4406 and 2 skipped; web 3602; updater 202; release 23 |
| `npm run test:integration` | passed, 407 tests, on `lifeos_test` (target printed by the set-up) |

## Live check

**Set-up**

- The test API ran on port 4100 and the web app on 5174, against `lifeos_test`. The launcher printed `Database target: host 127.0.0.1:5432, database lifeos_test` and "Outbound variables empty: 12 of 12". The log also said "Automatic Garmin sync is off".
- The preview demo data were loaded into `lifeos_test` for Monday 14 December 2026.
- Port 4000 was never queried, and `lifeos` was never written to.
- The screenshots show the fictional profile name "Alex".

**Part C, run first, on the full demo day**

- The window was 1280 px wide, which gives a 1000 px aligned list.
- All six watched lines keep their track on the first row.
- Only "Weekly episodes" is cut: it reads "… ends Sun 20 …".
- The same holds at 1366 and 1920.

**Part B**

The Character page reads "1,494 XP to Character level 13".

**Part A**

- The demo data have no day without routines, and Monday is the busiest day. So I built a scratch empty day: I archived all 13 demo routines in `lifeos_test` through the API. Weight, drinks and scores were already logged that day, so nothing was left in the list.
- Measured in the browser at each width:

| Window | Layout | Text rows | Block / list width | Left edge (message, header) |
|---|---|---|---|---|
| 1920 | aligned | 1 | 1167 / 1167 | 264, 264 |
| 1440 | stacked | 1 | 703 / 703 | 256, 256 |
| 390 | folded | 1 | 358 / 358 | 16, 16 |

- In dark mode at 1920 the measures are the same.
- Clicking "Plan a routine" opened `/routines?plan=new` with the "New routine" form.

**Screenshots**, in `docs/reports/0057-atlas-fixes/`:

| File | Shows |
|---|---|
| `empty-day-1920-default.png` | Part A, empty day at 1920 |
| `empty-day-1440-default.png` | Part A, empty day at 1440 |
| `empty-day-390-default.png` | Part A, empty day at 390 |
| `empty-day-1920-dark.png` | Part A, dark mode |
| `plan-a-routine-1920-default.png` | The form opened by "Plan a routine" |
| `day-list-1280-default.png` | Part C, 1000 px list |
| `character-1920-default.png` | Part B |

## Choices and deviations

1. **"Plan a routine" on every empty day.** The link shows on every empty day that Today displays, past days included. The spec does not limit it to today, and the form is the same whatever the day.
2. **No new token or size.** The new rules only use existing tokens.

## Proposals for later specs

1. **Stacked layout.** With a 1440 px window (703 px list), four of the six watched lines still put their track under the text, on a row of its own. Part C covered only the aligned layout. The same ellipsis rule could apply in the stacked layout.
2. **New routine form.** The form shows "Choose at least one day." as soon as it opens, before any input. This is existing behaviour, seen during the live check. It could appear only after a first save attempt.

## Files

Added:

- `docs/specs/0057-atlas-fixes.md`
- this report
- `docs/reports/0057-atlas-fixes/` (7 screenshots)
- `apps/web/src/features/today/atlas/AtlasDayList.test.tsx`

Changed:

- `apps/web/src/features/today/atlas/AtlasDayList.tsx`, `atlas-day-list.ts`, `atlas-day-list.module.css`, `atlas-today.test.tsx`
- `apps/web/src/features/today/today-frame.ts`, `TodayPage.tsx`
- `apps/web/src/app/TodayRoute.tsx`, `routes.test.tsx`
- `apps/web/test/render-today.tsx`
- `apps/web/src/features/milestones/character-view.ts`, `character-view.test.ts`, `CharacterPage.test.tsx`

No version change and no new dependency.
