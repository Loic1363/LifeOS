# Report 0069 — Studio refinements: no frame, one screen, fewer extras

## Status

Done. Every acceptance criterion is met and every check passes.

- **No frame.** The Studio window fills all the space under the top bar and beside the sidebar. The three dots are gone.
- **One screen.** Drinks Overview and Sleep Last night show everything without scrolling on a 1920 × 960 page, in English and in French. They also fit at 1440 × 800.
- **Fewer extras.** Both notes under the source lists are gone. Their facts are now on the pages they describe.

Three things to know before you try it:

- **The two pages adapt to the height of the window.** Charts and rows share the space left, so both columns always end together. With the demo data, the pages still fit when the window is 160 px shorter than yours.
- **Early in the week, the weekly chart of Drinks is taller.** "This week, day by day" has one row on Monday and seven on Sunday, and the chart takes the space of the missing rows.
- **Nothing is released.** The version is unchanged.

## Checks

All ran on 20 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Web: 4225 tests (4219 before). Contracts: 524. API: 5024 passed, 2 skipped. Updater: 202. Release tool: 23 |
| `npm run test:integration` | Passes: 425 tests. Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data, scratch database, the 14 outbound variables empty. No request to an outside address |

## Acceptance criteria

1. **No margin, no dots.** On a 1920 × 960 page, the window goes from x = 232 (the edge of the sidebar) to 1920, and from y = 56 (under the top bar) to 960. Tests check that the dots are gone from the window and from the thumbnail.
2. **No scrollbar at 1920 × 960.** The measurements are below.
3. **Nothing is lost.** The list-of-facts test passes unchanged: 38 facts and 7 chart readings. The notes are gone.
4. **Screenshots** are listed below.
5. **No new dependency, colors and sizes from tokens, same frame.** The 195 elements of the sidebar and the top bar have the same position and the same computed style in Atlas and in Studio, on both pages at 1920 px.
6. **Build, lint, format:check, test and test:integration pass.**

### Heights measured in the browser

`scrollHeight` and `clientHeight` of the window content. Equal values mean no scrollbar.

| Page | Drinks Overview | Sleep Last night | Before this task |
| --- | --- | --- | --- |
| 1920 × 960, English, dark and light | 856 = 856 | 856 = 856 | 248 px and 146 px too tall |
| 1920 × 960, French | 856 = 856 | 856 = 856 | Drinks 248 px too tall, Sleep not measured |
| 1920 × 1080, English and French | 976 = 976 | 976 = 976 | Not measured |
| 1440 × 800, English and French | 696 = 696 | 696 = 696 | 452 px and 306 px too tall in English |

- **Weeks of 34 and 33 drinks**: Drinks Overview also fits at the three sizes in English, and at 1920 × 960 and 1440 × 800 in French.
- **Another day or night chosen in the strip**: both pages fit at 1920 × 960.
- **The limit**: in French at 1920 px wide, both pages fit on a page 800 px high. At 760 px they scroll by 32 px (Drinks) and 36 px (Sleep).

## What changed

### More compact

| Element | Before | Now |
| --- | --- | --- |
| Title | 40 px, date under it | 26 px, date on the same line |
| Strip of days | 84 px high | 60 px |
| Toolbar | 56 px | 48 px |
| Sentence | 60 px high | 48 px |
| Ring | 124 px | 96 px |
| Weekly chart on Overview, with its titles | 324 px | 304 px at 1920 × 960, 226 px at 1440 × 800 |
| "Night by night" on Last night | 12 nights | 7 nights |

The other sub-pages follow the same spacing. At 1920 × 960, the ten I measured all fit, except All nights, whose list scrolls.

### What moved or shrank

| Content | Where it is now |
| --- | --- |
| "This week, day by day" | Still on Overview, with shorter rows |
| "Last 30 days" | Still on Overview, without the first and last dates under the charts. They are in Water and Coffee |
| Nights 8 to 12 | All nights |
| Standard units, average water | On Overview at 1920 px. On narrower windows (1132 to 1631 px, sidebar included), in Drinks and Water only |
| Weekly limit | On the weekly chart, and in Drinks |
| Weekly target of alcohol-free days | In Alcohol-free days |
| "No weekly goal is set" | "Weekly limit: Not set" in Drinks, "Weekly target: Not set" in Alcohol-free days |
| Meaning of the number beside a night | The heading of the column: "Score of 100". On a phone it stays "Score", and the sentence above says "83 of 100" |

### Found with a heavy week

With 34 drinks in a week, the limit line crossed the numbers of the small columns, and its label could cover the first one. The numbers now stand in front of the line, and the label moves to the last column when the first has no room.

## Screenshots

In `docs/reports/0069-studio-refinements/`, with demo data, in dark unless the name says light.

| Screen | Files |
| --- | --- |
| Drinks Overview | `drinks-1920x960-dark`, `drinks-1920x960-light`, `drinks-fr-1920x960`, `drinks-1920x1080`, `drinks-1440x800`, `drinks-390` |
| Drinks, weeks of 34 and 33 drinks | `drinks-heavy-week-1920x960` |
| Sleep Last night | `sleep-1920x960-dark`, `sleep-1920x960-light`, `sleep-fr-1920x960`, `sleep-1920x1080`, `sleep-1440x800`, `sleep-390` |
| Thumbnail without dots | `style-picker-1920` |

The 390 px screens show the top of the page. The floating bar fits; the page scrolls under it as before.

## Deviations

- **The window also loses its rounded top corners on the phone**, where the darker ground showed above it.
- **The widths at which the layout changes are now 28 px lower** on the screen (1632, 1372 and 1132 px). The rules follow the width of the window, which gained those 28 px.
- **The list button stays at the right of the source list**, where it was, now without the dots at its left.
- **Tokens no longer used were removed**: the ground, the dots, the radius of the window and a duplicate phone size.
- **No progress file was kept.** The three parts were done in one go.

## Proposals for later specs

- The box that appears when pointing at a night is too narrow for its text, which runs over the chart. Its text and its component date from before this task, so I left them as they were.
- Let the charts of the other sub-pages use the empty space under them.

## Correction 1

Done on 20 December 2026. The five points are in place on Drinks and Sleep, and the phone did not change.

### What changed

1. **List button.** It is on the row of "Overview" or "Last night", at its right, and the empty row above the list is gone. When the list is hidden, the button is at the same height, at the left of the toolbar.
2. **Backgrounds.** The source list now has the background of the sidebar, with the hairline before the content. The sentence, the cards and the chart tracks all share one step above the content.

| Surface | Dark | Light |
| --- | --- | --- |
| Sidebar and source list | `#111111` | `#f7f7f7` |
| Content | `#191919` | `#ffffff` |
| Sentence, cards, buttons, tracks | `#222222` | `#f5f5f5` |

3. **Reveal on hover.** With the list hidden, the mouse at the left edge slides it in, and it slides away once the mouse has left. Measured in the browser: 159 to 173 ms to open, 311 to 326 ms to close. It stays while the focus is inside. Choosing an entry or pressing Escape closes it. With reduced motion, it appears and goes without sliding.
4. **Night box.** It is as wide as its text, up to the width of the chart, and continues on a second line when the chart is narrower (three on a phone in French). It opens below the first nights and above the last ones. On all the nights of Last night at five widths, and of All nights at 1920 px, in both languages, no box left the chart and no text was cut.
5. **Coral bar.** Its shading is the same; a test now keeps its colors.

### Checks

| Check | Result |
| --- | --- |
| Web tests of the touched modules and of the pages | 755 pass, with the hover timing, the focus, the list of facts and the contrast checks of 0068 |
| `npm run lint`, `npm run format:check` | Pass |
| Drinks Overview and Sleep Last night at 1920 × 960 | No scrollbar: 856 = 856 in English (dark and light) and in French, and with the list hidden in English |
| The same pages at 1440 × 800, English and French | No scrollbar: 696 = 696 |
| Phone, 390 px, 7 screens in dark and light | Every element has the same position, size and colors as before the correction |
| Sidebar and top bar, Atlas against Studio | No difference in position or style on 195 elements |

The full suites, the integration tests and `npm run build` were not run again: this correction did not ask for them.

### Screenshots

In `docs/reports/0069-studio-refinements/`, at 1920 × 960 in English. The other screenshots of that folder date from before the correction.

| Screen | Files, each in `-dark` and `-light` |
| --- | --- |
| List open | `correction-1-drinks-open`, `correction-1-sleep-open` |
| List hidden | `correction-1-drinks-hidden`, `correction-1-sleep-hidden` |
| List revealed by hover | `correction-1-drinks-revealed`, `correction-1-sleep-revealed` |

`correction-1-sleep-night-box` shows the box of a night, in dark only.

### Deviations

- **The phone keeps its former greys.** "Do not change it" was taken to the letter, so Studio has one set of greys for the phone and one for wider screens. Using the new ones everywhere is a small change if you prefer it.
- **The night box is also corrected on the phone**, where its text ran out of it too. It appears only when a night is touched.
- **In the list revealed by hover, the button keeps the list open** beside the page. On narrower windows, where the list cannot stay open, it closes it.
- **Hover works at every width above the phone**, also where the list is always behind its button (screens under 1372 px).
- **The list does not open while a mouse button is held**, so that selecting text up to the edge does not call it.
