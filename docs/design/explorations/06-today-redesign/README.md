# Design exploration 06 — Today, rethought

Seven directions for a Today page that answers three questions in this order: what should I do now, how am I doing, what needs attention. Each is drawn as a complete page inside the real sidebar and top bar, on the same busy day and on the same quiet day. Nothing in the application was changed.

`summary.png` places the seven side by side.

| Direction | 1920 × 1080, busy day | Full page, busy day | 1920 × 1080, quiet day | Drawn with |
|---|---|---|---|---|
| 1 — Focus | `direction-1-focus.png` | `direction-1-focus-full.png` | `direction-1-focus-quiet.png` | Default |
| 2 — Agenda | `direction-2-agenda.png` | `direction-2-agenda-full.png` | `direction-2-agenda-quiet.png` | Default |
| 3 — Task list | `direction-3-task-list.png` | `direction-3-task-list-full.png` | `direction-3-task-list-quiet.png` | Default Dark |
| 4 — Bento | `direction-4-bento.png` | `direction-4-bento-full.png` | `direction-4-bento-quiet.png` | Default |
| 5 — Editorial | `direction-5-editorial.png` | `direction-5-editorial-full.png` | `direction-5-editorial-quiet.png` | Default |
| 6 — Command center | `direction-6-command-center.png` | `direction-6-command-center-full.png` | `direction-6-command-center-quiet.png` | Default |
| 7 — Light | `direction-7-light.png` | `direction-7-light-full.png` | `direction-7-light-quiet.png` | Default, plus the new values listed below |

**Recommendation: direction 7**, which is direction 3 in a light look close to the references; direction 3 as it stands if no new look is wanted now. The comparison, the ranking and the content audit are in `docs/reports/0038-today-exploration.md`.

Only Focus is taller than the screen (1375 px). The six others end above 1080 px, so their full-page image is the same picture as their 1920 × 1080 image.

## The two days

**Busy day.** The demo data of the seed as the application shows it on Sunday 29 November 2026: score 831, five plans (two open, three done), a 10 km run that is the longest ever, a museum outing, a workout, a calendar event and an all-day event, everything logged. The page is drawn at 21:40, so that every seeded entry lies in the past. Every figure was read from the application running on the seeded data.

**Quiet day.** Saturday 5 December 2026 at 09:10: nothing planned, nothing on the calendar, nothing logged yet, only the night from the watch. This day is constructed. Its figures continue the seeded week by hand; the application did not produce them.

Two oddities of the generated data are left as they are: the workout of 19:15 falls during "Dinner at Mum's" (19:00 to 21:30), and the alcohol-free stretch starts at 02:00 although the night starts at 01:10. Because of the second one, direction 2 does not put the last drink on its line of hours.

## What the seven share

- **The shell is the real one.** Sidebar, top bar and the page header (date, day controls, "Log day") are the application's own markup and style rules, taken from the running application with the custom properties of Default and Default Dark. They are in `tools/shell/`.
- **Fonts, icons, tokens.** Onest from the installed font package, Solar Linear icons drawn from the installed icon package, colours, sizes and text styles through the custom properties of the themes. Where a direction needs a value that is not a token, it is listed under that direction.
- **One fact, one place.** The day is described as 35 facts (`tools/content.mjs`). The generator counts how often a page reads each fact and reports any fact read twice; none is. What still echoes is derived, and kept on purpose: the plan target "8 km or more" beside the 10 km of the run, and "Under 100 kg, 1 kg to go" beside 101 kg.
- **Gone from Today in all seven.** The "Weight journey" bar, "Alcohol energy", the "Running · 12 weeks" chart, the longest alcohol-free stretch with "Edit last drink", the best sleep score of 30 nights, and the three stacked rows that showed the same areas from three angles.
- **One alcohol item, one weight item.** The timer and "2 of 7 drinks this week" sit together; the weight sits with its change of the week and, in most directions, its milestone.
- **Measured in the browser, on the 14 pages.** No text is cut, nothing leaves the content frame, and the plans (or "Nothing planned today"), the "Log day" button and the score all end above 1080 px.

| At 1920 × 1080, busy day | Plans, top to bottom | Score, top to bottom | Page height |
|---|---|---|---|
| 1 Focus | 174 to 484 | 724 to 916 | 1375 |
| 2 Agenda | 142 to 290 | 143 to 501 | 1080 |
| 3 Task list | 175 to 347 | 174 to 861 | 1080 |
| 4 Bento | 142 to 592 | 142 to 592 | 1080 |
| 5 Editorial | 162 to 394 | 162 to 526 | 1080 |
| 6 Command center | 386 to 766 | 175 to 305 | 1080 |
| 7 Light | 333 to 513 | 174 to 861 | 1080 |

"Log day" is at 89 to 121 px in every direction, where it is today.

---

## Direction 1 — Focus

**Idea.** One column of 760 px in the middle of the page and one card in it: "Now", the single most pressing thing, with its actions at full size. Everything else is a quiet line under it.

**Order of the column.** Now; then (the other open plans, what is not logged, the next plan, the plans already done on one line); the score with its pillars and its 26 weeks; four key figures as rows; "Worth a look" (a record, the milestone); the six sections of the log as marks.

**What is "now".** The first of: an overdue plan, a plan due today, a section of the day not logged yet. On the quiet day it is "Weigh in".

**Type and colour.** Title of the card at 44 px, score at 96 px, figures at 20 px, text at 14 and 13 px. One white card with a 14 px radius; every other block is separated by hairlines. Colour only in the area squares, the overdue text and the deltas.

**New values.** Column 760 px; figure rows on columns of 148 and 220 px; milestone bar 160 px wide.

**Shows 19 of the 35 facts.** The values of the six logged sections are not on the page, only their state: they are one press away in the entry panel. Sleep duration, steps, heart rate and the gym week are absent.

---

## Direction 2 — Agenda

**Idea.** The day is read as time. What has an hour sits on a line of hours, in the blocks of the calendar; what has none sits above it ("Any time today": the plans without an hour) or in the right panel.

**Line of hours.** Entries in order with their times in a gutter of 112 px: the night with its score, the run that fulfilled the "Long run" plan and carries the record mark, the outing, the calendar event with the workout beside it where they overlap, a "Now" line, then tomorrow's first entries. Stretches with nothing are short hatched strips with their length, not empty hours: a quiet day is three lines, not an empty grid.

**Right panel, one sheet of 424 px.** The score at 96 px with its pillars; "Without an hour" (weight, drinks, learning, mood, each with its value or "Not logged" and a "Log" button); "This week" (running, alcohol with the alcohol-free stretch, gym, the weight milestone).

**Type and colour.** Blocks take the area tint and a 3 px edge as calendar items do; an overdue plan has a red edge; a calendar event is neutral with a calendar icon. Colour is position in time here, and the page is the most coloured of the light ones.

**New values.** Gutter 112 px, panel 424 px, long blocks 80 px high.

**Shows 26 facts.** Absent: score history, steps, heart rate.

---

## Direction 3 — Task list

**Idea.** Three groups in one sheet, each with a tinted bar and a count: "To do today", "To watch", "Done". Every item of the day is one line of 44 px with the same columns: mark, name, area, value with a chip, a note, its actions.

**Where an item goes.** To do: open plans and sections not logged, then one line for the next plan. To watch: a figure that is off or under way (a low sleep score, a week goal not reached, the milestone, the alcohol-free stretch). Done: plans done, goals reached, sections logged. The same figure changes group with its state: the sleep score is under "To watch" at 63 and under "Done" at 84.

**Right panel, 424 px.** The score at 96 px, its change, its 26 weeks, and the three pillars with every criterion and its points. This breakdown exists today only on hover.

**Type and colour.** Drawn with Default Dark, unchanged: the bars of the groups take the warning, hover and success surfaces, chips the status colours. It is the densest direction and the one that needs no new colour.

**New values.** Row 44 px, columns of 200 and 104 px, progress marks 96 px wide, panel 424 px.

**Shows 26 facts.** Absent: steps, heart rate.

---

## Direction 4 — Bento

**Idea.** A grid of twelve columns where each area is one tile and appears once, the tile taking the tint of its area. The score and the plans are the two large tiles; drinks and weight are stacked beside them; sleep, run and gym follow; the small ones close the grid.

**Tiles.** Each has the area square and name, one large figure (44 px, 30 px for the small ones), one line of context, and where it applies a thin bar toward the week goal. A pen says the tile opens the entry panel, an arrow that it opens the area page.

**Quiet day.** The plans tile becomes "Log the day" with one line per section, and the tiles with nothing to say are not drawn: eight tiles instead of twelve.

**Type and colour.** Colour is the ground: nine tints on one page, with a 20 px radius. It is the direction closest to the page of today, tidied.

**New values.** Tile radius 20 px; log lines 44 px.

**Shows 29 facts**, the most of the seven: it is the only one that keeps steps and heart rate as tiles of their own.

---

## Direction 5 — Editorial

**Idea.** The day is told, not tabulated. A lead sentence at 44 px says what is left to do, with the actions under it; eight short paragraphs at 24 px say how each area went, figures in ink and the rest in grey; the score is the one giant figure, 132 px, in a right column.

**Right column, 448 px.** The score, one sentence for its change, and one ruler of 1000 points cut in three (400, 300, 300), each part filled to its points. Under it, the log in one sentence, with buttons when something is missing.

**Type and colour.** No box and no tint at all: two ink hairlines, soft hairlines between paragraphs, the area squares in small capitals labels. The only colour in the text is the overdue plan.

**New values.** Lead 44 / 52 px in weight 500; paragraph 24 / 32 px in weight 400; labels in capitals with 0.04 em of spacing; column 448 px; lead at most 1040 px wide.

**Shows 25 facts.** Absent: score history, heart rate; the record is a clause of the running sentence.

---

## Direction 6 — Command center

**Idea.** A strip, then a board. The strip is one sheet with the score, its pillars as three thin bars, and four key figures with their change. The board has three columns: "To do", "In progress", "Done".

**Board.** To do: one card per open plan with a black "Done" button, or "Log the day" with its sections; then the next plan on a hatched line. In progress: what has a bar (the milestone, the gym week, the weekly goals not reached, the logging streak). Done: the plans done, and one card "Logged today" with a line per section.

**Alert.** A pale red line between strip and board, only when something is off: on the busy day, the short night told by two facts the application already computes for the Sleep and Heart pages.

**Type and colour.** Monochrome: columns on the hover grey, white cards, ink bars, black buttons. Colour only in squares, marks and the alert.

**New values.** None beyond the proportions of the strip (the score cell is 2.1 times a figure cell).

**Shows 26 facts.** Absent: score history, sleep times, steps.

---

## Direction 7 — Light

**Idea.** Direction 3, redrawn close to the references. The three groups and the score panel are kept. In the manner of the references, the four key figures leave the list for a strip of four cards with a change badge, so the list holds only things to do, to watch and done.

**What changes from direction 3.**
- Four cards above the list: weight, sleep score, running this week, alcohol-free, each with a badge (green, red or neutral) and one line.
- The group bars become rounded, tinted bars inside a white panel: orange for "To do today", blue-grey for "To watch", green for "Done", each with its count in a small white box.
- The area is a tinted pill in the colour of the area, as the category chips of the references.
- "Done" is a filled green mark; the first action of a line is a black button.
- Panels are white with a 16 px radius and a soft shadow on a slightly grey ground; rows are 48 px.

**New values.** Ground `#f4f4f6`; panel line `#ececef`; panel radius 16 px; panel shadow `0 1px 2px rgba(20, 20, 20, 0.04), 0 8px 24px rgba(20, 20, 20, 0.05)`; group tints `#fff1e3`, `#eef1fb`, `#e6f6ec`; to-do mark `#d9770b`; to-watch mark `#5b6ad9`; group bar 36 px high with a 10 px radius; area pill 22 px high; row 48 px. The pills use the existing area tints and edges, the badges the existing delta colours.

**Shows 26 facts**, the same as direction 3.

---

## Tools

`tools/` holds what drew the pages. Plain Node.js, about 2,900 lines, no dependency beyond what the repository already installs.

- `shell/`: the application shell as taken from the running application (markup of sidebar, top bar and page header, the style rules that apply to them, the custom properties of both themes).
- `content.mjs`: the busy day and the quiet day, and the counter of facts.
- `parts.mjs`, `icons.mjs`, `page.mjs`: shared marks, buttons, bars and trend line; the icons; the page around a direction.
- `directions/`: one module per direction, markup and style together. `light.mjs` reuses `task-list.mjs`.
- `summary.mjs`, `build.mjs`: the summary page; the 14 pages and the list of images to take.
- `shoot.mjs`: screenshots through headless Microsoft Edge, from exploration 05, with full-page capture added.

To regenerate: `node tools/build.mjs <work-dir>`, then `node tools/shoot.mjs <temporary-profile-dir> <work-dir>/jobs.json`. Both directories are scratch. `build.mjs` prints, for each direction, the facts it leaves out and any fact read twice; `shoot.mjs` prints the measurements of the table above.

## Limits of this exploration

- **Browser.** Drawn as static pages and captured in headless Microsoft Edge 158 only, at 1920 × 1080. No other width, no phone, no other browser.
- **States.** No hover, focus, loading or error state; no open entry panel; no reward dialog.
- **Quiet day.** Constructed by hand, as said above.
- **Dark.** Only direction 3 is drawn in Default Dark. Directions 1, 2, 5 and 6 use tokens only and would follow; direction 4 would need its nine tints looked at on dark; direction 7 is a light look by definition.
- **Sentences.** Direction 5 is written for these two days. A real one needs every case: one plan or five, no run, no data from the watch.
- **Classification.** What is "now" in direction 1, and what goes to "To watch" or "In progress" in directions 3, 6 and 7, are rules written for these two days, not specified ones.
