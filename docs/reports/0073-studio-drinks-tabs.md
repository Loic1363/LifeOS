# Report 0073 — Studio Drinks in the layout of direction B

## Status

Done, with Addition 1 and Correction 1. Every acceptance criterion is met and every check passes.

- **Drinks in Studio opens in five tabs**: Alcohol, Water, Coffee, Energy and Weight, joined to a large panel, as in direction B. The sidebar stays the main menu.
- **The former Drinks is still there, unchanged.** Settings, Appearance, "Drinks layout" switches between "Tabs" (the default) and "Sidebar".
- **Nothing scrolls at 1920 × 960** on the five tabs, also with two weeks of 34 drinks. Measured in English on all five, and in French on Alcohol, Energy and Weight.

Four things to know before you try it:

- **The database gains one column.** The migration `20261221180000_drinks_layout` adds it to the settings, with "tabs" as its value. Your `lifeos` was not touched: the migration runs there when you apply it as usual.
- **I had deleted the former Drinks when Correction 1 arrived.** I put it back and compared it with your build of 20 December. See "The former layout".
- **At 1440 × 800, the Alcohol tab scrolls.** The former Overview did not.
- **Nothing is released.** The version is unchanged.

## Checks

All ran on 21 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4487 tests (4376 before). Contracts: 525. API: 5029 passed, 2 skipped. Updater: 202. Release tool: 23. In a first run with everything in parallel, two API tests that depend on time limits failed (an upload on a slow drive, a map archive). They passed alone and in the full API run after it |
| `npm run test:integration` | Passes: 428 tests (425 before). Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data, scratch database (`127.0.0.1:5433`, `lifeos_test`), the 14 outbound variables empty. No request to an outside address |

## Acceptance criteria

1. **Tabs, header and Alcohol tab.** The header holds the title, the date and "Edit last drink"; only the five tabs stand between it and the panel. The page has 904 px at 1920 × 960 and its content takes 904 px, on the five tabs in dark and light, and on Alcohol in French. With two weeks of 34 drinks, it was measured again on the five tabs in English, and on Alcohol, Energy and Weight in French. With a full year of days, on Alcohol and Energy.
2. **The list of facts passes for both layouts.** The 29 facts of Drinks each have a tab, and 19 more cover what the former sub-pages and the sentence said.
3. **Numbers and colors.** Each day with drinks holds its number. The colors are tokens, and the contrast checks pass in dark and light, with one written exception.
4. **Screenshots** are listed below.
5. **Sleep, Atlas and the other pages are unchanged.** See "The former layout". No new dependency.
6. **Build, lint, format:check, test and test:integration pass.**

## What each tab shows

| Tab | Content |
| --- | --- |
| Alcohol | The counter and its bar toward the longest stretch, every day with its number of drinks, three figures of the month, drinks per week, alcohol-free days per week, weight this month |
| Water | Today, average, highest, every day, the last 30 days in squares of 25 cl |
| Coffee | The same, with the total; one square is one cup |
| Energy | The month, this week, twelve weeks, sugary drinks, every day, energy per week, and a Soda section |
| Weight | The weight of the alcohol of the month, alcohol and soda as body weight, every day in grams, and the change, without alcohol and at this pace, in squares of 0.1 kg |

- **The latest 34 weeks at most** are in the Alcohol matrix, so that each number stays readable. Its title names the first day shown. The other tabs show up to a year.
- **The box of a day in Alcohol** also gives its water and its coffees. It replaces "This week, day by day".
- **On the phone**, the five tabs show their name and value. The floating bar and the sheet stay on Sleep, and on Drinks in the Sidebar layout.

### Where the removed sentence went

| It said | Now |
| --- | --- |
| Time without alcohol, longest stretch, fresh start, no drink yet | The counter and the sentence under it |
| Alcohol-free days of the week, best in some weeks | The chip under "Alcohol-free days" |
| Drinks of the week against the limit | The line under "Drinks per week" |
| Drinks of today or of a past day, water, coffees | The square of the day and its box; the Water and Coffee tabs |

### The two arrows of the toolbar

They went to the previous and the next sub-page, not to another day or period. The tabs replace them, so nothing is lost. The Sidebar layout keeps them.

### "Edit last drink"

It opens Today on the day of the last drink, with the editing panel, as before. When no alcoholic drink was ever logged, it is greyed out and its tooltip says why, in both languages.

### Addresses

| Address | In Tabs | In Sidebar |
| --- | --- | --- |
| None | Alcohol | Overview |
| `?view=water`, `coffee`, `energy`, `weight` | The tab | The sub-page |
| `?view=overview`, `drinks`, `alcohol-free` | Alcohol | The sub-page |
| `?view=soda` | Energy | Soda |
| `?view=alcohol`, or an unknown value | Alcohol | Overview |

Back and forward work. With the keyboard, the arrows, Home and End move between the tabs; Enter or Space opens one.

### The written exception to the contrast rule

The deep blue of alcohol-free days (`#1d4561`) has a contrast of 1.7 : 1 with the panel in dark, under the 3 : 1 asked of every mark. The exception is in `studio-tabs-contrast.ts`, for this mark only, with its reason: a filled square and an outlined one already tell an alcohol-free day from a day not logged. The blue of the current stretch has 3.9 : 1 with it in dark and 2.1 : 1 in light.

## The former layout

I had deleted eight of its files, as the approved plan said, and changed shared charts, before Correction 1 arrived.

- **Restored word for word**: the pages, texts and view functions, from their full text printed at the start of the work. Their line counts match.
- **Rebuilt**: one style sheet, `week-day-rows.module.css`, from its rules in your production build of 20 December. Its rules are the same, its layout in the file may differ.
- **Compared**: that build and the new code ran side by side on the same data. Every element was compared by position, size, color, font and text.

| Compared | Pages | Result |
| --- | --- | --- |
| Drinks, Sidebar layout: 1920 px dark in English, 1920 px light in French, phone dark and light | 32 | Identical |
| Sleep, Body and Today in Studio: 1920 px dark and light, phone dark | 15 | Identical, except the running clock of Today, once |
| Today, Drinks and Sleep in Atlas: 1920 px, dark and light | 6 | Identical |

Its tests are kept and pass. One of their helpers now waits for the page to appear, because the page first reads the setting.

## Screenshots

In `docs/reports/0073-studio-drinks-tabs/`, in English with demo data unless the name says otherwise.

| Screen | Files |
| --- | --- |
| The five tabs at 1920 × 960 | `alcohol`, `water`, `coffee`, `energy`, `weight`, each in `-1920x960-dark` and `-1920x960-light` |
| Alcohol in French | `alcohol-fr-1920x960-dark` |
| Two weeks of 34 drinks | `alcohol-heavy-weeks-1920x960-dark` |
| Phone | `alcohol-390-dark`, `alcohol-390-light` |
| The setting | `settings-drinks-layout-1920x960-dark` |

## Deviations

- **The deep blue is for the dark theme.** In light, alcohol-free days are `#4a90c4`, which reaches 3 : 1 without an exception.
- **"Edit goals" is a link beside "Drinks per week".** The reference header has no place for it.
- **The seconds of the counter show only during the first day.** The former page also showed days, hours and minutes after that.
- **The setting belongs to the installation**, like the theme and the style. LifeOS has one user, so it is the same on every device.
- **Drinks stays empty for an instant while the setting is read**, so that the wrong layout never appears first. If the settings cannot be read, the tabs open.
- **The Weight tab has a small chart**, which the reference does not have: the specification asks for one in each tab.
- **On the phone, Drinks in tabs uses the colors of the wide page**, not the greys of Studio on the phone.
- **The box of a day grew with its text** in the tabs. "1 coffee" ran out of it at first. The 2,560 boxes of Alcohol, Energy and Weight were checked in both languages, wide and on the phone.
- **Many heavy weeks in a row make small dots.** Two weeks of 34 keep full-size dots. With twelve in a row they would be about 7 px wide, by calculation only.

## Open questions

None.

## Proposals for later specs

- Remove the losing Drinks layout once chosen. `docs/architecture.md` lists what each one needs.
- Fill the free space of Water, Coffee and Weight, whose charts are lower than those of Alcohol.
- Make the Alcohol tab fit smaller windows, such as 1440 × 800.
