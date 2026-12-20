# Report 0070 — Studio: the sidebar becomes the page's navigation

## Status

Done, with both additions. Every acceptance criterion is met and every check passes.

- **The sidebar drills down.** In Studio, opening Drinks or Sleep slides the main menu away and shows the sub-pages in the same column. "‹ Main menu" brings the menu back and keeps the page open.
- **"›" goes back in.** In the main menu, the open area shows "›". Choosing it returns to the sub-pages.
- **The top bar is one band**, logo included. The sidebar slides and scrolls under it.
- **The second column is gone**, with its button and its reveal on hover. The page is 256 px wider at 1920 px.

Four things to know before you try it:

- **"›" keeps the sub-page you were on.** From Water, "‹" then "›" brings you back to Water, not to Overview.
- **The main menu stays after "‹"** while you move between sub-pages with the arrows of the toolbar. It changes only when you choose "›" or another area.
- **The band is on every Studio page**, Today and Settings included. Otherwise it would change shape each time you open Drinks or Sleep.
- **Nothing is released.** The version is unchanged.

## Checks

All ran on 20 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4256 tests. Contracts: 524. API: 5024 passed, 2 skipped. Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 425 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test`. It ran before your second addition, which changed only the web application, and was not run again |
| Live run | API on 4100, web on 5174, headless Edge, demo data, scratch database (`127.0.0.1:5433`, `lifeos_test`), the 14 outbound variables empty. No request to an outside address |

## Acceptance criteria

1. **Sub-pages in the sidebar, Atlas unchanged.** The back control and the area menu are there, and nothing of the source list column remains. Today, Drinks and Sleep in Atlas were compared with their state before the task, in dark and light: every element has the same position and style, except the running alcohol-free timer.
2. **The list-of-facts test passes**, unchanged.
3. **No scrollbar** at the two sizes, in English and French. The measurements are below.
4. **The phone is identical.** On 7 screens in dark and light, every visible element has the same position, size and colors as after Correction 1 of 0069. Three invisible wrapper elements are gone.
5. **Screenshots** are listed below.
6. **No new dependency, colors and sizes from tokens, no request to an outside address.**
7. **Build, lint, format:check, test and test:integration**: see "Checks".

### Heights measured in the browser

`scrollHeight` and `clientHeight` of the page. Equal values mean no scrollbar.

| Page | Drinks Overview | Sleep Last night |
| --- | --- | --- |
| 1920 × 960, English (dark and light) and French | 856 = 856 | 856 = 856 |
| 1440 × 800, English and French | 696 = 696 | 696 = 696 |
| 1300 × 800, French | 696 = 696 | 696 = 696 |

Drinks Overview also fits with weeks of 34 and 33 drinks, at 1920 × 960 and 1440 × 800, in both languages. Under 1132 px wide, the two columns become one and the page scrolls, as before.

## What changed

### The sidebar

| Action | What happens |
| --- | --- |
| Open Drinks or Sleep | The main menu slides to the left, the sub-pages come from the right, in 200 ms |
| "‹ Main menu" | The opposite slide; the page stays open |
| The open area, or its "›" | Slides to the sub-pages again, on the same sub-page |
| The title ("Sleep ⌄") | Opens a menu of the seven other areas |
| Jump to the other Studio area | The sub-pages change in place, without a slide |
| Jump to an area without sub-pages | The main menu slides back |

- **Keyboard.** Tab goes through the logo, the back control, the area menu, then every section and sub-page in order. Escape closes the area menu and returns to the title. After a slide, the focus is on the back control, or on the open area in the main menu. It moves only if it was in the sidebar.
- **Reduced motion.** The panels change at once, checked in the browser.

### The top bar

One hairline runs under the whole band, and the hairline of the sidebar starts below it. When the window is too low for the main menu, the menu now scrolls under the logo instead of taking it away.

Atlas and Studio were compared on Today, Body, Drinks and Sleep at 1920 × 960, in dark and light, with the main menu shown. No part of the logo, search, sync, buttons or account changed position, size or style. The differences in the top bar and the sidebar are:

| Difference | Expected |
| --- | --- |
| The vertical hairline beside the logo is gone | Yes |
| A horizontal hairline runs under the logo | Yes |
| "›" beside the open area, on Drinks and Sleep | Yes, from your first addition |
| The background of the logo area: `#141414` instead of `#111111` in dark, `#fafafa` instead of `#f7f7f7` in light | No, see "Deviations" |

### The page

| | Before | Now |
| --- | --- | --- |
| Width of the page at 1920 px | 1432 px | 1688 px |
| Right column at 1920 px | 372 px | 478 px |
| Water meters in "This week, day by day" | 200 px | 312 px |
| At 1440 px | 300 px right column, without standard units and average water | 372 px right column, with both |

The right column takes three tenths of the width.

### Colors

The page shows two backgrounds, with the values of Correction 1 of 0069. A test keeps them.

| Surface | Dark | Light |
| --- | --- | --- |
| Sidebar | `#111111` | `#f7f7f7` |
| Content | `#191919` | `#ffffff` |
| Inner surfaces | `#222222` | `#f5f5f5` |

## Screenshots

In `docs/reports/0070-studio-sidebar-drill-down/`, at 1920 × 960 with demo data.

| Screen | Files |
| --- | --- |
| Drinks drilled down | `drinks-1920x960-dark`, `drinks-1920x960-light`, `drinks-fr-1920x960` |
| Sleep drilled down | `sleep-1920x960-dark`, `sleep-1920x960-light` |
| Main menu after "‹", with "›" | `main-menu-drinks-1920x960-dark` and `-light`, `main-menu-sleep-1920x960-dark` and `-light` |
| Area menu open | `area-menu-1920x960-dark`, `area-menu-1920x960-light` |

The phone has no new screenshot: it is unchanged, so those of 0069 still hold.

## Deviations

- **The logo area takes the background of the top bar.** You expected only the hairlines to differ, but the two backgrounds were not the same, and a faint edge would have stayed where the hairline was.
- **Today, Insights and Settings get the band too**, although ADR-0046 says that the top bar and the logo do not change and these pages are out of scope. Your second addition is more recent, and their content is the same as in Atlas. ADR-0046 is recorded as you wrote it.
- **Opening a Studio page by its address does not slide.** There is no main menu to slide away at that moment.
- **The content stops growing at 1760 px**, the limit of the other pages of LifeOS. At 1920 px it fills the whole width; on a screen of 2560 px, margins remain.
- **The style thumbnail in Settings still draws a second column.** Settings is out of scope, so I left it.
- **The selected sub-page is grey**, like the selected item of the sidebar, and no longer coral. The phone keeps coral.
- **The list of the phone's bottom sheet stays in the code**, under a name that says so (`PhonePageList`).

## Proposals for later specs

- Redraw the Studio thumbnail in Settings without its second column.
- Let the charts of the other sub-pages use the empty space under them, now wider.
