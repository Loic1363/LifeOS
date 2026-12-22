# Report 0074 — Studio Drinks tabs: less text, one grid, no empty space

## Status

Done. Every acceptance criterion is met and every check passes.

- **Less text.** No paragraph is left in the five tabs. Each title has at most one short line and two chips. What the sentences said is now in a chip, in the box of the chart it belongs to, or removed when the same tab already shows it.
- **One grid.** The five tabs share three columns: about 420, 760 and 300 px at 1920. Every block of every row starts and ends on these column edges, and the titles of a row sit on one baseline.
- **No empty space.** The bottom row follows the top row with 24 px on every tab, and the panel ends 24 px under its last row.
- **New charts.** Water per week, Coffee per week and Alcohol as body weight per week, each over 12 weeks in square columns.
- **Day matrices.** Water, Coffee, Energy and Weight now start at the first day with an amount. They show at least 12 weeks.

Things to know before you try it:

- **The bottom row of Alcohol has a new order**, as agreed: Alcohol-free days per week, then Drinks per week, then Weight this month.
- **A chart's sentence goes to its box when a chip already says it.** That is the case for every "last week against your average" sentence. See "Sentences under the charts".
- **Nothing is released.** The version is unchanged. No migration.

## Checks

All ran on 22 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4505 tests (4487 before). Contracts: 525. API: 5029 passed, 2 skipped. Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 428 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, scratch database (`127.0.0.1:5433`, `lifeos_test`), the 14 outbound variables empty. No request to an outside address |

## Acceptance criteria

1. **No paragraph, short lines, two chips at most.** A new test checks every block of the five tabs: at most two chips, at most one line, and no line over 50 characters. In the live run, no line wraps or runs out of its block at 1920 × 960, in English or in French.
2. **Shared column edges and title baselines.** Measured in the browser on the five tabs, in both languages. The measuring script is kept outside the repository, as agreed. Results are below.
3. **No empty band.** The gap between rows is 24 px, the standard row gap. The space under the last row is 24 px. Both hold on the five tabs with the demo data, with two weeks of 34 drinks, and with data logged only over the last 6 weeks, in English and French.
4. **New per-week charts and fixed weight squares.** Water, Coffee and Weight each have their per-week chart, with its average as a chip. The squares of "Weight this month" measure 20 px on Alcohol and on Weight.
5. **Day matrices start with the data.** With data of the last 6 weeks, Water and Coffee start "since 11 November", and Energy and Weight "since 20 November". Each shows 12 weeks, the earlier days drawn as not logged.
6. **Nothing scrolls at 1920 × 960**, in English and French, in all the cases of criterion 3.
7. **The list-of-facts test passes.** Every fact moved or removed is listed below.
8. **Screenshots** are listed below.
9. **The Sidebar layout, Sleep, Atlas and the other pages are unchanged.** See "Unchanged pages". No new dependency.
10. **Build, lint, format:check, test and test:integration pass.**

## Measures at 1920 × 960

The numbers are the same on the five tabs and in both languages.

| Measure | Value |
| --- | --- |
| Columns (left – right, px) | 288 – 708, 756 – 1516, 1564 – 1864 |
| Bottom-row blocks | Every edge on one of these columns: Alcohol uses the three; Water, Coffee and Weight use 1 + 2 and 3; Energy uses 1 and 2 + 3 |
| Title baseline | One per row: y = 252 on the top row, y = 601 on the bottom row |
| Gap between the rows | 24 px |
| Space under the last row | 24 px |
| Figures column | Never lower than its row |
| Squares of "Weight this month" | 20 px |
| Squares of the day matrix | 34 px |

**Boxes:** 2,920 chart boxes were opened one by one with the keyboard, on the five tabs, wide and on the phone, in both languages. None runs out of the panel or is cut.

## What each tab shows

| Tab | Top row | Bottom row |
| --- | --- | --- |
| Alcohol | Alcohol-free for, every day, the month (drinks, alcohol-free days, alcohol energy) | Alcohol-free days per week, Drinks per week, Weight this month |
| Water | Today, every day since the first water, average and highest | Water per day (30 days), Water per week (12 weeks) |
| Coffee | The same, with the total | Coffee per day, Coffee per week |
| Energy | Alcohol energy of the month, every day, this week, last 12 weeks, sugary drinks | Alcohol energy per week; Soda per day with its four figures |
| Weight | Alcohol this month, every day, alcohol and soda as body weight | Alcohol as body weight per week, Weight this month |

### Titles, lines and chips

| Block | Title | Chips | Line |
| --- | --- | --- | --- |
| Counter | Alcohol-free for | "Longest 18 d 4 h". "Fresh start" or "Longest yet" replaces it when it applies | "You match it on Saturday 26 December at 21:55" while the longest stretch is ahead |
| Alcohol matrix | Every day since 25 August | — | The legend, in one row in the title line |
| Drinks in December | (label) | "↓ −7 drinks · −53.8 %" | "from 9 by 22 Nov · 17.8 standard units" |
| Alcohol-free days | (label) | "2 this week", "best in 8 weeks" | — |
| Alcohol energy | (label) | "0.25 kg of body weight" | — |
| Alcohol-free days per week | Alcohol-free days per week | "Target 5 · met 9 of 12", "Avg 5.4 · 17 wk" | The sentence, when it is kept |
| Drinks per week | Drinks per week, with "Edit goals" | "Limit 7 · 7 left" ("at limit", or "2 over" in coral), "Avg 2.7 · 17 wk" | The sentence, when it is kept |
| Weight this month | Weight this month | — | "1 square = 0.1 kg", or "Change and pace need more weigh-ins" |
| Water / Coffee per day | Water per day | "Last 30 days", "1 square = 25 cl" | The sentence, when it is kept |
| Water / Coffee per week | Water per week | "Avg 12.52 L · 17 wk", "1 square = 2 L" | — |
| Energy matrix | Energy every day since 25 August | — | Legend |
| Alcohol energy per week | Alcohol energy per week | "Avg 521 kcal · 17 wk", "1 square = 250 kcal" | The sentence, when it is kept |
| Soda per day | Soda per day | "Last 30 days", "1 square = 25 cl" | — |
| Weight matrix | Body weight every day since 25 August | — | Legend |
| Alcohol as body weight per week | Alcohol as body weight per week | "Avg 68 g · 17 wk", "1 square = 20 g" | — |

The French texts follow the same pattern, for example "Record 13 j 0 h", "Limite 7 · reste 7", "Moy. 2,7 · 17 sem.", "Objectif 5 · atteint 9 sur 12" and "Vous l'égalerez le samedi 26 décembre à 21:55".

### Sentences under the charts

The rule, as agreed:

- A sentence that compares last week or yesterday with the average always goes to the box of its column. The average chip already gives the average, and the column gives the value.
- Any other sentence stays under the title if it is 50 characters or less. Otherwise it goes to the box of its column.

| Data | Chart | Sentence | Where |
| --- | --- | --- | --- |
| Demo | Drinks per week | "0 drinks last week, your fewest in 8 weeks" | Line in English, box in French (longer than 50 characters) |
| Demo | Alcohol-free days per week | "7 days last week, your best in 8 weeks" | Line in English, box in French |
| Demo | Alcohol energy per week | "0 kcal last week, your lowest in 8 weeks" | Line in English, box in French |
| Demo + 2 weeks of 34 | Drinks per week | "34 drinks last week, 17-week average 6.3 drinks" | Box (average) |
| Demo + 2 weeks of 34 | Alcohol-free days per week | "0 days last week, 17-week average 4.8 days" | Box (average) |
| Demo + 2 weeks of 34 | Alcohol energy per week | "4,825 kcal last week, 17-week average 1,000 kcal" | Box (average) |
| Both | Water per day | "1.5 L yesterday, 30-day average 1.96 L" | Box (average) |
| Both | Coffee per day | "3 days above your average in a row" / « 3 jours d'affilée au-dessus de votre moyenne » | Line, in both languages |

In tabs, a "in a row" sentence no longer ends with "(average over 30 days)": the Average figure of the same tab, or the average chip of the same chart, gives the period.

## Facts moved or removed

| Fact | Before | Now |
| --- | --- | --- |
| The longest stretch | Sentence under the counter | Chip "Longest 18 d 4 h", also in the bar's box |
| The dates of the longest stretch | Same sentence | The bar's box "Longest 18 d 4 h · 6 to 24 Oct" |
| The way to the longest stretch | "7 of 18 days." in the sentence | The bar's box "7 of 18 days" |
| One square of the bar is N days | "One square is 7 days." | The bar's box "1 square = 7 days" |
| The day the longest stretch is matched | Same sentence | The counter's line |
| Counting from a fresh start | "Since your fresh start." | Chip "Fresh start" |
| The drinks of this week against the limit | "This week 0, 2 under your limit." | Chip "Limit 2 · 2 left" |
| The weekly limit and the weeks over it | "A full column is your limit of 7; 1 of 12 weeks went over it, in a stronger color." | The limit is in the chip. The weeks over it are in the box of each such week: "Over the limit · 1 of 12 weeks" |
| The weekly target and the weeks that met it | "Your target of 5, the line, is met in 6 of 12 weeks." | Chip "Target 5 · met 6 of 12" |
| The weekly averages | "4 a week on average over 17 weeks." under both charts | Chips "Avg 4 · 17 wk" and "Avg 4.8 · 17 wk" |
| No limit, no target | "Weekly limit: not set.", "Weekly target: not set." | Chips "No limit", "No target" |
| The alcohol-free days of this week, best in some weeks | One chip "1 this week, best in 17 weeks" | Two chips "1 this week", "best in 17 weeks" |
| The scale of the square charts | "One square is 250 kcal.", "Last 30 days. One square is 25 cl." | Chips "1 square = 250 kcal", "Last 30 days", "1 square = 25 cl" |
| The body weight of the month's alcohol energy (Energy) | Line under the counter | Chip "0.17 kg of body weight" |
| The energy of the twelve weeks | "In all" with the note "over 12 weeks" | Label "Last 12 weeks" |
| The average and total of soda | Notes "over 30 days" | Chips "over 30 days" |
| **Removed** "One dot is one drink." | Line | The box of a week already says "3 drinks" |
| **Removed** "One square is one day." | Line | The box of a week already says "6 alcohol-free days" |
| **Removed** "This week 1." under Alcohol-free days per week | Line | The column in progress and the chip "1 this week" of the same tab |
| **Removed** "This is the body weight that the energy of alcohol stands for." | Line on Weight | The title "Alcohol this month" and the unit kg already say it |
| **Removed** "from alcohol and soda" in the titles of the Energy and Weight matrices | Title | The box of each day gives alcohol and soda apart |

**In the list-of-facts test:**

- Seven expected texts changed: the longest stretch, the way to it, this week against the limit, the target, and the averages. The averages fact is now two facts, one for drinks and one for alcohol-free days.
- "The weekly limit and the weeks over it, in sight" became "the weeks over the limit, in the box of each". It is checked with the keyboard, through the boxes of Drinks per week.
- The names of the Energy and Weight matrices changed in the keyboard checks.
- The box of a week may now end with a detail, so the beer check accepts one.

No fact is lost. The 29 facts of Drinks and the 19 added in 0073 each still have a tab.

## Unchanged pages

Your build from before this task and the new build ran side by side on the same data. Every element was compared by position, size, color, font and text.

| Compared | Pages | Result |
| --- | --- | --- |
| Drinks, Sidebar layout, 8 sub-pages: 1920 px and phone, dark and light | 32 | Identical |
| Sleep (3 views), Body and Today in Studio: 1920 px and phone, dark and light | 20 | Identical, except the running clock of Today once (identical on a second run) |
| Drinks, Sleep and Today in Atlas: 1920 px and phone, dark and light | 12 | Identical |

## Screenshots

In `docs/reports/0074-studio-drinks-lighter/`, in English, dark, with demo data, unless the name says otherwise.

| Screen | Files |
| --- | --- |
| The five tabs at 1920 × 960 | `alcohol-1920x960-dark`, `water-1920x960-dark`, `coffee-1920x960-dark`, `energy-1920x960-dark`, `weight-1920x960-dark` |
| Data starting 6 weeks ago | `water-6-weeks-1920x960-dark`, `weight-6-weeks-1920x960-dark` |
| Alcohol in French | `alcohol-fr-1920x960-dark` |
| Phone | `alcohol-390-dark`, `water-390-dark` |
| Also | `alcohol-1920x960-light`, `alcohol-heavy-weeks-1920x960-dark` (two weeks of 34 drinks) |

## Deviations

- **The grid is set by one token.** The three columns are in the ratio 21 : 38 : 15. At 1920 the middle column is 760 px, just enough for the 34 numbered weeks of Alcohol. Narrower windows keep the same ratio.
- **Lines and legends stay on one row at 1920.** On the phone they wrap again.
- **Chips sit beside the title.** They wrap under it only when the column is too narrow: Alcohol-free days per week, the per-week charts and Alcohol energy per week. On a key figure, chips sit beside the value.
- **A box can wrap.** The boxes of the tab charts now wrap within the space on their side of the column. Before, long boxes in French ran off the phone screen. This option is used only in the tabs.
- **The per-week Water and Coffee charts have no number under each column.** At about 25 px a column there is no room. The box gives the value and the days logged.
- **The weekly averages of water, coffee and body weight** come from the daily history of up to 365 days. They count the full weeks before this one that have at least one logged day, like the average of drinks. The API is unchanged.
- **The 12 weeks of a short matrix count from this week back.** With less data, the earlier days are drawn as not logged and their box says "Not logged". The title names the first logged day.
- **"Longest yet" wins over "Fresh start"** when both apply, so the counter keeps one chip.

## Open questions

None.

## Proposals for later specs

- The spoken summary of a matrix says "1 days" for a single day: the singular is missing in the Drinks wording. This was already the case before this task.
- On Weight, the counter rounds to 0.3 kg while "Alcohol as body weight" says 0.25 kg. Showing the same rounding in both places would avoid a reading that looks like a contradiction.
- The numbers under Alcohol energy per week are close together at 420 px when a week passes 1,000 kcal ("645 1,505"). A shorter form such as "1.5k" would leave room.
- Remove the losing Drinks layout once chosen. Make the Alcohol tab fit smaller windows, such as 1440 × 800.
