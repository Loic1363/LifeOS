# Report 0068 — Studio style, part 1: the window frame, Drinks and Sleep

## Status

Done. Every acceptance criterion is met and every check passes.

- **Studio is a fourth style**, in Settings and in the account menu, with its own thumbnail. Atlas stays the default.
- **Drinks and Sleep open in the Studio window**: eight sub-pages each, the strip of days, the sentence with pills, and the new charts, in dark and light, in English and French.
- **Every other page is the Atlas one.** The sidebar and the top bar do not change.

Four things to know before you try it:

- **In French, only Drinks and Sleep are translated among the area pages**, and only in Studio. The others stay in English until their turn.
- **The two arrows of the toolbar go to the previous and the next sub-page.** They are not the browser's back and forward, which also work.
- **"Drinks per week" shows two averages.** 3.2 covers the 12 weeks drawn; 3.6, in the sentence written by the API, covers all 17 weeks of the demo data. Atlas has both too, but gives the first one only to screen readers.
- **Nothing is released.** The version is unchanged.

## Checks

All ran on 19 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4209 tests (4094 before). Contracts: 523. API: 5023 passed, 2 skipped. Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 425 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data, scratch database, the 14 outbound variables empty |

The last edit, the type of a parameter in one web test file, came after the full lint and the integration run. That file was linted again on its own; the build and all the unit tests ran after it.

## Acceptance criteria

1. **Studio on Drinks and Sleep, Atlas elsewhere.** Tests compare the content of seven pages in both styles, Today and Insights among them. On screen, at 1920 px in dark, Insights, Body, Gym, Routines, Calendar and Settings (Versions) have no differing pixel; Today has 2.
2. **No information lost.** A test lists 38 facts of the Atlas pages (29 for Drinks, 9 for Sleep) and finds each one in a Studio sub-page. Seven more are read from the charts with the keyboard, such as the beer of a week or the stages of a night.
3. **English and French.** The 16 sub-pages are checked for English words left in French, on a wide screen and on a phone. A missing message fails the build.
4. **Screenshots** are listed below.
5. **No new dependency, tokens only, no outside request, same frame.** The browser runs asked for no outside address. The sidebar and the top bar are covered in the next section.
6. **Build, lint, format:check, test and test:integration pass.**

### The sidebar and the top bar

Their 195 elements have the same position and the same computed style in Atlas and in Studio, on both pages at 1920 px.

The captures are not identical to the last pixel: up to 4 pixels differ in the sidebar on Drinks, 72 to 76 on Sleep, and up to 2 in the top bar, by at most 20 of 255 where measured. As no position and no style differs, this comes from the way the browser draws the same elements. The exploration had found the same 72 pixels.

## What was built

| Part | Content |
| --- | --- |
| Registry | A style can name the one it is based on. A component is looked up in Studio, then Atlas, then Classic |
| Tokens | A dark and a light set, applied only inside the window. Tests keep texts at 4.5 : 1 and marks at 3 : 1 |
| Window | Panel, toolbar, three decorative dots, title and date, source list with folding sections, phone bar and bottom sheet |
| Drinks | Overview, Drinks, Alcohol-free days, Energy, Water, Coffee, Soda, Weight |
| Sleep | Last night, All nights, Deep, REM, Light, Awake, 7 nights, 30 nights |
| Charts | Columns on tracks, nights on a clock scale, rings, thin columns. The three bar charts have a text summary and can be read with the arrow keys |
| API | Two read-only fields in the daily summaries: `alcoholicDrinks` and `sodaMl`. No database change |
| Documents | ADR-0045, architecture, features, visual reference, themes, and a "Studio" page in the style guide |

Widths, with the sidebar included:

| Screen | Source list | Side column |
| --- | --- | --- |
| 1660 px and more | Open, 256 px | 372 px |
| 1400 to 1659 px | Open, 240 px | 300 px |
| 1160 to 1399 px | Behind its button | 300 px |
| 768 to 1159 px | Behind its button | Under the page, in two columns where they fit |
| Under 768 px | Bar at the bottom, whole list in a sheet | Under the page |

## Screenshots

In `docs/reports/0068-studio-style-part-1/`, with demo data.

| Screen | Files |
| --- | --- |
| Drinks | `drinks-1920-dark`, `drinks-1920-light`, `drinks-1440`, `drinks-1100`, `drinks-390`, `drinks-fr-1920` |
| Sleep | `sleep-1920-dark`, `sleep-1920-light`, `sleep-1440`, `sleep-1100`, `sleep-390` |
| Style picker | `style-picker-1920` |

The 1440, 1100 and 390 px screens are in dark, the theme of the reference. Those of Drinks and Sleep are taller than a real screen, to show the whole page: the window normally scrolls inside.

## Deviations

- **Source list at 1400 to 1659 px: 240 px instead of the planned 224**, so that "Alcohol-free days" stays on one line.
- **Phone: the ring comes before the chart**, as in the reference. The plan did not say so.
- **"Edit last drink" is in the toolbar only**, on every sub-page, not repeated under the timer.
- **The new charts are in `ui/studio`**, beside the other parts of the style, not in `ui/charts`.
- **Small changes to shared code, without visible effect**: the area sentences take a language, the Atlas Drinks and Sleep pages load their data through shared hooks, and three helpers were extracted so that Studio could reuse them.
- **The three tests that used "studio" as an unknown style** now use "unknown-style". The other tests that list the styles or the style guide pages include Studio.

## Proposals for later specs

- Remember the folded sections and the hidden source list after a reload.
- Give the three window dots a job, as suggested in the exploration.
- Place the sleep clock face in "Last night".

## Correction 1

Done on 19 December 2026. "Drinks per week" now gives one average, 3.6 over 17 weeks, in the sentence and beside the title. This replaces the remark about two averages under "Status".

### Cause

The sentences average the latest complete periods, 30 at most: 17 weeks in the demo data. Studio averaged the 12 weeks drawn, including the one in progress. The same gap could appear on alcohol-free days, water, coffee and sleep.

### What changed

- **Studio follows the rule of the sentences.** Its averages cover the complete weeks with something logged, the logged days before today, and the recorded nights, 30 at most. No sentence of the API changed.
- **Every average and total names its period**, in English and French:

| Place | Example |
| --- | --- |
| Beside a chart | "3.6 on average over 17 weeks", "7,650 kcal over 12 weeks" |
| Lists of figures | "3.6 a week, over 17 weeks", "45 cups, over 30 days" |
| Source list of Drinks | "Alcohol, this month", "Other drinks, today", "Body, this month" |
| Summaries for screen readers | The same average and the same period as on screen |

- **A sentence such as "3 days above your average in a row"** does not say which average. In Studio, the period follows it: "(average over 30 days)".
- **"7 nights" no longer shows the sentence of the score**, which is about up to 30 nights. It stays on Last night, All nights and 30 nights.
- **Soda** has no sentence. Its average covers the days drawn, like its total.

### Good to know

- **Some Studio averages now differ from those Atlas gives to screen readers**, which still cover the 12 weeks or 30 days drawn. The Atlas pages are unchanged.
- **Studio reads one year of history for these averages**, through the existing routes: 52 kB of weeks and 76 kB of days for Drinks, 126 kB of nights for Sleep. Each answer took 63 ms at most on this PC. It was not measured on the Raspberry Pi. The charts do not wait for it.
- **The contracts gained two constants**, the number of periods and the nights that count. A test keeps them equal to those of the API.

### Checks

| Check | Result |
| --- | --- |
| Web tests | 4219 pass (4209 before) |
| Contracts tests | 524 pass (523 before) |
| API tests of the sentences and their agreement with the contracts | 187 pass |
| `npm run lint`, `npm run format:check` | Pass |
| Reading of 12 sub-pages in English and French, with demo data | Each average matches the sentence beside it |

The full API suite, the integration tests and `npm run build` were not run again: this correction did not ask for them. No API source file changed, only a test.

### Screenshots

`correction-1-drinks-en-1920` and `correction-1-drinks-fr-1920`, in `docs/reports/0068-studio-style-part-1/`. The other Drinks screenshots of that folder date from before the correction and still show 3.2.
