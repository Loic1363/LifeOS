# Report 0071 — Studio polish: the sentence, chart notes, the sidebar scrollbar

## Status

Done, with your addition about the scrollbar. Every acceptance criterion is met and every check passes.

- **The sentence is in the header.** It has no box, starts at the left edge of the title, and the strip of days follows it.
- **No note under a chart.** The only one was under "Night by night". The part worth keeping is now in the box that appears when you point at a night.
- **The sidebar never shows a scrollbar** in Studio. It still scrolls when its content is too tall.
- **The thumbnail** shows the sidebar, then a full-width page.

Two things to know before you try it:

- **I could not reproduce the one-pixel scroll in the drilled-down menu.** I found and fixed a cause in the main menu only. See "The one-pixel scroll".
- **On a page 800 px high, the main menu is really too tall**: 853 px of entries for 744 px. It scrolls there, without a scrollbar, and nothing shows that "Files", "Style guide" and "Settings" are below.

Nothing is released. The version is unchanged.

## Checks

All ran on 20 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4326 tests (4256 before). Contracts: 524. API: 5024 passed, 2 skipped. Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 425 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data, scratch database (`127.0.0.1:5433`, `lifeos_test`), the 14 outbound variables empty. No request to an outside address |

## Acceptance criteria

1. **The sentence and the notes.** The title and the sentence both start at x = 264 on a 1920 px page. A test opens the 16 sub-pages in both languages, on a wide screen and on the phone, and looks for a note under each chart.
2. **No scrolling on the two first pages.** The measurements are below.
3. **The sidebar.** `scrollHeight` equals `clientHeight` wherever the content fits. The measurements are below.
4. **Screenshots** are listed below.
5. **Atlas is unchanged.** Today, Drinks and Sleep were compared with their state before the task, in dark and light: every element has the same position and style, except the running alcohol-free timer. No new dependency; colors and sizes come from tokens.
6. **Build, lint, format:check, test and test:integration pass.**

### Heights of the two pages

`scrollHeight` and `clientHeight` of the page. Equal values mean no scrolling.

| Page, in English and French | Drinks Overview | Sleep Last night |
| --- | --- | --- |
| 1920 × 960 | 856 = 856 | 856 = 856 |
| 1440 × 800 | 696 = 696 | 696 = 696 |
| 1300 × 800 | 696 = 696 | 696 = 696 |

They also fit at the three sizes, in both languages, with weeks of 34 and 33 drinks.

### Heights of the sidebar

The values are the same in English and French.

| Page | Sub-pages of Drinks and Sleep | Main menu |
| --- | --- | --- |
| 1920 × 960 | 904 = 904 | 904 = 904 |
| 1440 × 800 and 1300 × 800 | 744 = 744 | 853 for 744: really too tall, it scrolls |

## What changed

### The sentence

| | Before | Now |
| --- | --- | --- |
| Place | In a box under the strip of days | In the header, under the title and its date |
| Size | 17 px, 16 px on narrow windows and on the phone | 18 px, 16 px on the phone (title 26 px, text 14 px) |
| Start of the charts, from the top of the page | 188 px | 162 px |

The pills did not change. The 26 px gained go to the charts and the rows: at 1920 × 960, "Drinks per week" and "This week, day by day" are each 13 px taller.

Only Drinks Overview and Sleep Last night have such a sentence. The phone follows the same order.

### The note of the nights

| What the note said | Where it is now |
| --- | --- |
| Each bar runs from bedtime to wake-up | Already in the box of a night, as its two times |
| The order of the stages is not recorded | A last line in that box: "Minutes grouped by stage: their order is not recorded." |

Screen readers hear that last sentence in the summary of the chart. The box stays readable on every night, at five widths, in both languages. The list-of-facts test passes unchanged.

### The one-pixel scroll

- **Main menu, fixed.** The 16 px of empty space under its last entry counted as content. In a window slightly too low for that space, the menu scrolled by a pixel or a few, although every entry was visible. Each calendar you add moves this limit by 33 px, so it can fall near your 960 px page. That empty space is gone.
- **Drilled-down menu, not reproduced.** It has about 400 px to spare at 1920 × 960. It never scrolled at 61 window heights, at display scales of 90, 100, 110 and 125 %, with its sections open or folded, nor in the production build.

### Scrolling without a scrollbar

Checked in both menus, in dark and light, in windows made too low on purpose:

| Way to scroll | Result |
| --- | --- |
| Wheel or trackpad | Scrolls |
| Touch | Scrolls (checked on the drilled-down menu, in dark) |
| Arrow keys, End | Scroll |
| Tab | Brings each entry into view, down to the last one |
| Scrollbar | 0 px wide, in a browser set to show them |

## Screenshots

In `docs/reports/0071-studio-polish/`, in English with demo data unless the name says otherwise.

| Screen | Files |
| --- | --- |
| Drinks Overview | `drinks-1920x960-dark`, `drinks-1920x960-light`, `drinks-fr-1920x960`, `drinks-390` |
| Sleep Last night | `sleep-1920x960-dark`, `sleep-1920x960-light`, `sleep-390` |
| All nights | `all-nights-1920x960-dark`, `all-nights-1920x960-light` |
| Sidebar while pointed at | `sidebar-pointed-drilled-dark` and `-light` at 1920 × 960, `sidebar-pointed-main-menu-1440x800-dark` and `-light` |
| Box of a night | `sleep-night-box-1920x960-dark` |
| New thumbnail | `style-thumbnail-1920x960-dark`, `style-thumbnail-1920x960-light` |

## Deviations

- **Texts beside a chart title stay**, such as "3.9 on average over 17 weeks". They are above the charts, and some hold facts of the list.
- **The sentence under the facts of Weight stays** ("The change without alcohol and the pace need more weights and more days."). It is under a list of figures, not a chart, and appears only when data is missing.
- **The phone changed too.** You had asked to keep it as it is, but this task asks for the sentence on every Studio page. Its colors are the same.
- **When the main menu is too tall, its last entry touches the bottom of the window** once scrolled to the end. This comes from removing the empty space.
- **The menu drawer of the phone has no scrollbar either** in Studio, since you wrote "never".
- **No progress file was kept.** The four parts were done in one go.

## Proposals for later specs

- Show that the main menu continues below when it is too tall, for example with a soft fade at its bottom edge.
