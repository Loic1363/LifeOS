# Report 0072 — Studio: day matrices and dot columns from direction B

## Status

Done. Every acceptance criterion is met and every check passes.

- **Six sub-pages show every day as one square**: Drinks, Alcohol-free days, Water, Coffee, Soda and Weight.
- **"Drinks per week" on the Drinks sub-page is made of dots**: one dot is one drink, a full column is your weekly limit.
- **Overview, Energy and Sleep are unchanged**, and so is Atlas.

Two things to look at first:

- **Where drinks above the limit go.** They continue in new columns beside the full one, in a stronger coral. A week of 34 drinks with a limit of 7 is four full columns and six dots. Stacked above a limit line instead, the dots of such a week would be about 5 px wide on your screen.
- **Red-green color blindness.** With a limited perception of red, a day with one or two drinks and an alcohol-free day have close colors in dark. The box of the day and the keyboard reading tell them apart.

Nothing is released. The version is unchanged.

## Checks

All ran on 20 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4376 tests (4326 before). Contracts: 524. API: 5024 passed, 2 skipped. Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 425 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data, scratch database (`127.0.0.1:5433`, `lifeos_test`), the 14 outbound variables empty. No request to an outside address |

## Acceptance criteria

1. **The charts are in their places.** Tests open the six sub-pages and find one square for each day. They also check that Overview, Energy and the eight Sleep sub-pages have neither squares nor dots.
2. **Tooltips and keyboard.** A test points at every square of a matrix and finds its box. The keyboard moves by one day up and down, and by one week left and right; Home and End go to the first and the last day. Tests check that a day not logged differs from a day at zero on every page that has amounts. A real touch on two phone pages also opens the box of the day touched.
3. **Colors come from the Studio tokens.** Every colored level has a contrast of at least 3 : 1 with the page, in dark and light, on wide screens and on the phone. Neighboring levels differ by at least 1.5 : 1. Two quiet marks are below 3 : 1 on purpose; see "Deviations".
4. **No scrolling at 1920 × 960.** The measurements are below.
5. **Screenshots** are listed below.
6. **No new dependency, and Atlas is unchanged.** Today, Drinks and Sleep in Atlas were compared between the build before and the build after, in dark and light: only the running alcohol-free timer differs. Overview was compared pixel by pixel, with the same result; Energy and Sleep Last night are identical. The list-of-facts test passes without a change.
7. **Build, lint, format:check, test and test:integration pass.**

### Heights of the Drinks sub-pages

The page has 856 px at 1920 × 960 and 696 px at 1440 × 800. The table gives the place where the content ends. The values are the same in English and French.

| Sub-page | 1920 × 960, before | 1920 × 960, now | 1440 × 800, now |
| --- | --- | --- | --- |
| Overview | 840 | 840 | 680 |
| Drinks | 372 | 773 | 675 |
| Alcohol-free days | 488 | 772 | 656 |
| Energy | 370 | 370 | 370 |
| Water, Coffee | 326 | 728 | 612 |
| Soda | 338 | 710 | 594 |
| Weight | 210 | 612 | 496 |

Nothing scrolls at either size. Drinks also fits at 1920 × 960 with weeks of 34 and 33 drinks, and with a full year of days.

## What changed

### The day matrix

| Point | What it does |
| --- | --- |
| Period | From the start of the statistics to today, 365 days at most. A later fresh start of the drinks moves the first day |
| Size | The squares follow the width: 42 px with 18 weeks, 17 px with a full year on your screen |
| Phone | The latest 17 weeks at 390 px. The title names the first day shown |
| Today | Ringed |
| Day not logged | An outlined, empty square |
| Day at zero | A filled grey square, or a green one for alcohol |

### The meaning of the colors

| Sub-page | Squares |
| --- | --- |
| Drinks | 1, 2, 3 or more drinks in three corals; alcohol-free days in green |
| Alcohol-free days | Current stretch in the strongest green, other alcohol-free days in a quieter one, days with drinks in one coral |
| Water, Coffee, Soda | Four levels of one slate blue, each a quarter of your highest day in the period |
| Weight | The same blue for the energy of alcohol and soda together. The box gives both parts |

### The dot columns

- The number of drinks and the week are written under each column.
- A heavy week takes more width than a light one, so the dots stay large: 23 px on your screen, even with two weeks above 30 drinks.
- Empty dots show what was left before the limit.

### Data

`GET /api/days` now also gives the energy of alcohol and of sugary drinks for each day (`alcoholicKcal`, `sugaryKcal`). The daily summaries did not have them, and Weight needs them. They come from the existing calculation. The database does not change.

## Screenshots

In `docs/reports/0072-studio-day-matrices/`, in English with demo data unless the name says otherwise.

| Screen | Files |
| --- | --- |
| Drinks | `drinks-1920x960-dark`, `drinks-1920x960-light`, `drinks-fr-1920x960-dark` |
| Alcohol-free days | `alcohol-free-1920x960-dark`, `alcohol-free-1920x960-light` |
| Water | `water-1920x960-dark`, `water-1920x960-light` |
| Weight | `weight-1920x960-dark`, `weight-1920x960-light` |
| The six matrices at 390 px | `drinks-390-dark`, `alcohol-free-390-dark`, `water-390-dark`, `coffee-390-dark`, `soda-390-dark`, `weight-390-dark` |
| Weeks of 34 and 33 drinks | `drinks-heavy-weeks-1920x960-dark`, `drinks-heavy-weeks-390-dark` |
| A full year of days | `drinks-full-year-heavy-weeks-1920x960-dark` |

## Deviations

- **A limit of 0, 1 or 2 drinks, or no limit, uses columns of 7.** Columns that low would be hard to read. The legend then says "Full column: 7 drinks", and the drinks above the limit keep their stronger color.
- **The current stretch is marked on Alcohol-free days only.** On Drinks, its days are green like the other alcohol-free days, so that the two pages answer two questions.
- **The plan has no daily threshold**, so the levels are 1, 2, and 3 or more drinks.
- **Two marks are below a contrast of 3 : 1**: the grey of zero days and empty dots (1.3 : 1) and the outline of the days not logged (2.5 : 1). Stronger, they would cover pages where most days are at zero, such as Soda. A filled square and an outlined one differ by their shape, not only by their color.
- **Weight has one matrix, not two.** It adds alcohol and soda, as the specification counts six matrices for six pages.
- **The squares do not hold the number of drinks**, unlike the 1920 px image of direction B. The specification asks for levels and a box.
- **In a small desktop window, where the chart has less than about 510 px**, the matrix shows the latest weeks that fit, as on the phone.
- **No progress file was kept.** The parts were done in one go.

## Proposals for later specs

- Write the number of drinks in the squares of Drinks when they are large enough, as in direction B.
- Open a day from its square.
- The phone tabs of direction B, which this task leaves for later.
