# Design exploration 03 — Today, simplified

Three visual directions for a calmer Today page, each drawn as a complete page with the demo content of Sunday 15 November 2026. Nothing in the application was changed.

| Direction | Desktop 1920×1080 | Mobile 390 px | Close-up ×2 |
|---|---|---|---|
| A — Strip | `direction-a.png` | `direction-a-mobile.png` | `direction-a-detail.png` |
| B — Tiles | `direction-b.png` | `direction-b-mobile.png` | `direction-b-detail.png` |
| C — Timeline | `direction-c.png` | `direction-c-mobile.png` | `direction-c-detail.png` |

`recommended-dark.png` is direction A on dark surfaces.

**Recommendation: direction A.** Reasons, and what a spec would have to change, are at the end.

I kept the three directions proposed in the brief. They already differ on the two things that matter here: how much surface the two rows take, and whether colour is a marker (A), a ground (B) or a position in time (C).

## What the three share

### Every fixed rule, measured

| | A | B | C |
|---|---|---|---|
| Page height at 1920×1080 | 1080, no scroll | 1080, no scroll | 1080, no scroll |
| Last pixel of content | 972 | 972 | 1012 |
| Day row | 9 entries, one line | 9 entries, one line | 4 on the line of hours, 5 after it, one line |
| Week row | 4 cells, one line | 4 cells, one line | 4 cells, one line |
| Text cut or overflowing | none | none | none |

Measured in the browser: document height, the top position of every cell, and overflow of every cell and heading.

### One fact, one place

The current page says several things twice. "No fact appears twice" was applied to every figure, not only to the four named in the brief. The result is the same in the three directions:

| Area | KPI strip: how today compares | Day row: what happened | This week |
|---|---|---|---|
| Body | — | Weight 101 kg | 10.5 of 31.5 kg lost, 0.6 kg of it this week |
| Sleep | Score 69, 12 below the 7-day average | 6 h 11 min, 01:30 to 07:51 | — |
| Activity | Steps 22,969 · Active energy 1,236 kcal, 86 intensity minutes | Run 10 km · 5:26 /km, 09:00 to 09:54 | 21.2 of 20 km, 3 runs |
| Heart | Resting 58 bpm, 2 above last month | 52 to 176 bpm, lowest and highest | — |
| Drinks | — | 1 beer · 33 cl, water 2.25 L, coffee 2 cups | 7 of 7 drinks max, 4 of 5 alcohol-free days, 4 more than last week |
| Social | — | Housewarming at Julie and Sacha's, 21:15 to 00:45, with Julie, Sacha | — |
| Learning | — | 2 episodes in English, 30 pages | — |
| Gym | — | Core and legs, 19:15, 9 sets, 20 min | 2 of 3 sessions, 12 in the last 30 days |
| Mood and energy | — | Mood 4/5 · Energy 2/5 | — |
| Logging | Streak 17 days, 7 days logged this week | — | — |

What this costs, and it is the one decision I would ask the project lead to confirm:

- **Weight is no longer a KPI.** The brief puts weight in the day row, so "101 kg" can only stay there. It is still the subject of three places with three different facts: the day row (101 kg), the week row (the journey and this week's change) and the milestone (under 100 kg). If weight must remain a headline figure, it takes the place of Active energy and the Weight cell of the day row becomes the one accepted repeat.
- **Five KPIs, one of them new.** After the rule, four of the six remain (sleep score, steps, resting heart rate, streak). The fifth is Active energy with intensity minutes. Both values are already in the Garmin day; they were never shown on Today.
- **Three day entries show a detail they did not show before**, because their old line is now the KPI: bed and wake times for sleep, start and end for the run, lowest and highest heart rate. All three are already in the Garmin data.
- **"21 kg to go" is gone**: it is 31.5 minus 10.5. Its line now carries the weekly change, which therefore appears once.

What still echoes, and why I left it:

- "Longest run 10 km, Sun 15 Nov" in the records and "Run 10 km" in the day row. The record was set today; hiding either would be wrong on every other day.
- "Under 100 kg, 1 kg to go" beside "101 kg". Derived, but it is the milestone's whole content.

### Removed from Today in all three

- "Running · 12 weeks" chart (Activity page).
- "Alcohol energy" bar (Drinks page).
- "Alcohol this week" and "Weight" KPIs.
- The sleep score, the steps and the resting heart rate in the day cards.
- "21 kg to go".
- The tint and the 3 px edge of the day cards, except in B.

### Unchanged in all three

The score hero (841, three pillars with points, history line), the right column (timer, milestone, records), the top bar, the sidebar and the page header. Onest only, weights 400, 500 and 600. Area colours from the tokens. No badge, no gradient, no shadow. A change is plain text and only its number is coloured. A cell with no data keeps its title, takes the hatching and says "Not logged"; "No outing" is an answer, not a gap, and stays plain.

### About the content

- **Source.** `today-health-1920.png` for the score, the timer, the milestone, the records and the KPI values; the demo generator for the times (sleep 01:30 to 07:51, run 09:00 to 09:54, workout 19:15, outing 21:15 to 00:45), the heart range, the active energy and the weekday values of C.
- **Gym.** The screenshot reads "6 exercises · 27 sets · 3 workouts" because two workouts were logged by hand during report 0024. I drew the demo workout alone: Core and legs, 19:15, 9 sets, 20 minutes. The exercise count is left out; sets and duration say more in the same width.
- **Week row, gym.** "2 of 3 sessions" comes from the Gym page and "12 in the last 30 days" from the Health panel of the score.
- **History line.** Redrawn by eye from the screenshot.
- **Calendar.** "Weekend in the Ardennes · 19:00 Dinner at Mum's" stays in the heading of the day row, as today.
- **Close-ups.** Each `-detail.png` adds a second day row that is not in the brief: the same row when learning, mood and energy are not logged and there was no outing. Without it the hatching rule would not be visible anywhere, since everything is logged on 15 November.

---

## Direction A — Strip

**Idea.** The sheet becomes the page. The week and the day are its third and fourth lines, under the hero and the KPIs, each divided into cells by short vertical hairlines. No tint, no edge: the colour square is the only colour in both rows. The page is one object and four lines.

**Moved or gone, compared with `today-health-1920.png`.**
- The week and the day move from the page into the sheet. The sheet runs from 140 to 972 px.
- Day: 9 tinted cards on 3 rows (about 340 px with their heading) become 9 cells on one line (169 px with its heading).
- Week: 4 bars on 2 rows and a chart become 4 cells on one line (167 px).
- Bordered or tinted boxes: 10 → 1.

**Typography.** Score 132 px, timer 48, KPI figures 30, row headings 16/600. Week: label 14/500, figure 14, line 13. Day: title 13 in grey, value 15/500, detail 13 in grey. Four sizes in the two rows: 16, 15, 14 and 13.

**Spacing.** Hero padding 56 px, KPI strip 28, each row 26 above and 30 below, 40 px at the sides as in the hero. Week cells are four equal columns with 32 px of padding. Day cells take the width of their own text plus an equal share of what is left, with 16 px each side of the hairline. 108 px stay free under the sheet.

**How the day row reads.** Like one line of a table: nine titles on one baseline, nine values under them, details under those. The eye finds an area by its square and its title, then drops one line.

**Does well.**
- The calmest of the three. Nothing floats; nothing is tinted; the score is still the only large thing.
- The smallest build: the same components, restyled and moved.
- The hatching is quiet and clear in a row of plain cells.
- Works in dark without adjustment (see the theme preview).

**Does badly.**
- Nine cells of same-size text are a table row. It is orderly, not expressive, and nothing in it says which entry mattered today.
- Cell widths follow the text, so the hairlines move from one day to the next (compare the two day rows of the close-up).
- The row needs about 1,500 px. Between 768 and 1,600 px it cannot stay on one line; a spec has to choose a scroller or a wrap there.
- On mobile the day is a scroller: two and a half cells are visible, the rest is hidden until swiped.

**Mobile.** Week as a 2 × 2 grid, day as a horizontal scroller, both still inside the sheet. 2,180 px high.

---

## Direction B — Tiles

**Idea.** The page of today, compacted. The sheet keeps the hero, the KPIs and the right column; the week and the day stay on the page as two rows of small tiles. A tile has a 2 px line in the area colour across its top and a very pale tint. The top line replaces both the colour square and the 3 px left edge.

**Moved or gone.**
- Day: 9 cards on 3 rows become 9 tiles on one row, 94 px high.
- Week: 4 bars on 2 rows become 4 tiles, 122 px high, with the figure at 20 px.
- The score drops from 132 to 96 px (the narrow-screen size) and the hero from 56 to 40 px of padding: this is the dense one.
- Boxes: 10 → 1 sheet and 13 tiles.

**Typography.** Score 96 px, timer 48, KPI figures 30. Week tiles: title 13, figure 20/600 with the rest at 13, line 13. Day tiles: title 13 in grey, value 14/500, detail 12.5.

**Spacing.** 8 px between tiles, 12 to 14 px inside. Square top corners under the accent line, 8 px radius at the bottom. The tint is the area tint mixed at 62 % with white. 36 px between sections.

**How the day row reads.** As nine objects. The top lines make a band of nine colours that can be scanned before any word is read, and each tile is visibly something to press.

**Does well.**
- The fastest to scan by colour, and the closest to what the page is today: nobody has to relearn it.
- Each tile is an obvious button for the entry panel.
- The best of the three on mobile: a 2-column grid shows all nine entries without swiping.
- Weekly figures at 20 px are easier to read at a glance than A's 14 px.

**Does badly.**
- Thirteen tinted boxes under the sheet. It is tidier than today, not calmer: this is the look exploration 01 moved away from.
- Colour is a ground again and not only a marker. Thirteen top lines in eight colours are the loudest thing on the page after the score.
- The week row and the day row look alike, although one is progress toward goals and the other a log.
- Dark needs thirteen tints redefined, and a pale tint on a dark surface is hard to keep both visible and quiet.

**Mobile.** Both rows as compact grids: week 2 × 2, day in two columns with the outing across both. 2,586 px high, the longest.

---

## Direction C — Timeline

**Idea.** Both rows are read as time. The day is a line of the hours from 00:00 to 01:00 the next morning: sleep, the run, the workout and the outing sit where they happened, as blocks in the manner of the calendar (tint, 3 px edge). The five entries with no time (weight, heart, drinks, learning, mood and energy) follow as plain cells. The week is read by its days: each goal has seven small marks, Monday to Sunday, today in dark.

**Moved or gone.**
- Day: 9 cards become one line of hours with 4 blocks, then 5 cells. 182 px with its heading.
- Week: the 4 progress bars are replaced by 7-day marks: the week's weigh-ins as a line, kilometres per day, drinks per day, sessions per day. The figure "21.2 of 20 km" carries the progress; the bar is gone.
- Boxes: 10 → 1 sheet and 4 time blocks.

**Typography.** Score 132 px, timer 48, KPI figures 30. Week: title 13, figure 20/600, line 13, weekday letters 10.5. Day: area name 13 in grey, value 14/500, detail 12.5, hour labels 11.

**Spacing.** The line of hours takes 56 % of the width: 723 px for 25 hours, 29 px an hour, blocks 20 px high. Labels start at the left edge of their block, on two levels; a label on the upper level is tied to its block by a thin line. 186 px are kept free after the last hour for the label of a late entry. Weekday marks are 126 × 40 px, to the right of each figure.

**How the day row reads.** Left to right as the day went: a long night block, a short run, an empty afternoon, a sliver of workout, an evening that runs past midnight. Then the five figures. It is the only direction where the shape of the day is visible before reading.

**Does well.**
- It shows something no other direction shows: when things happened, how long they lasted, and how empty or full the day was.
- The weekday marks answer "which days?" for running, alcohol and gym, which a progress bar cannot.
- It reuses the calendar's block, so the day row and the Calendar page speak the same language.

**Does badly.**
- It is the busiest of the three: 28 weekday marks, 9 hour labels, two levels of labels. More to look at, not less.
- Labels collide as soon as two entries are close. Here the workout (19:15) and the outing (21:15) already need two levels and a leader line; a third evening entry would need a rule that does not exist yet.
- It depends on times. A drink has none in the demo data, so the beer stays among the plain cells; a day with no Garmin data leaves the line almost empty.
- The row is split in two kinds of things (a chart, then cells), and the split moves with the data: an outing with no time is a cell, with a time it is a block.
- The largest build: a new timeline component, label placement, the weekday marks, and a week row with no progress bar.
- On mobile the line of hours is a scroller that opens on the night; the evening is two screens to the right.

**Mobile.** Both rows as scrollers; the five plain figures in a 2-column grid under the line. 2,340 px high.

---

## Theme preview: direction A in dark

`recommended-dark.png`. Neutral greys only, as in light: sidebar `#111111`, page `#161616`, sheet `#1e1e1e`, hairlines `#2c2c2c`. The sheet is the lightest surface, as it is in light. Ink `#f2f2f2`, secondary `#c8c8c8`, muted `#a8a8a8`. Bars are filled in ink on a `#343434` track. The black button becomes a light one.

| Text | On the sheet | On the page | On the sidebar |
|---|---|---|---|
| Ink `#f2f2f2` | 14.9 : 1 | 16.2 : 1 | 16.9 : 1 |
| Secondary `#c8c8c8` | 10.0 : 1 | 10.8 : 1 | 11.3 : 1 |
| Muted `#a8a8a8` | 7.0 : 1 | 7.6 : 1 | 7.9 : 1 |
| Positive `#5ad097` | 8.7 : 1 | 9.4 : 1 | 9.8 : 1 |
| Negative `#ff8b7b` | 7.3 : 1 | 8.0 : 1 | 8.3 : 1 |
| Button text `#141414` on `#f2f2f2` | 16.5 : 1 | | |

| Square | Dark value | On the sheet | On the sidebar | Light value on the same sheet |
|---|---|---|---|---|
| Body | `#f07a35` | 6.0 : 1 | 6.8 : 1 | `#ef6818` 5.3 : 1 |
| Sleep | `#8a78ff` | 4.9 : 1 | 5.6 : 1 | `#664af8` 3.1 : 1 |
| Activity | `#27b393` | 6.3 : 1 | 7.2 : 1 | `#139c7e` 4.8 : 1 |
| Heart | `#da74d2` | 5.9 : 1 | 6.7 : 1 | `#bf59c6` 4.3 : 1 |
| Drinks | `#4c9de4` | 5.8 : 1 | 6.5 : 1 | `#136cb2` 3.0 : 1 |
| Social | `#ff5a9c` | 5.7 : 1 | 6.5 : 1 | `#f20575` 4.0 : 1 |
| Learning | `#dea416` | 7.5 : 1 | 8.5 : 1 | `#b98600` 5.1 : 1 |
| Gym | `#82ba1e` | 7.1 : 1 | 8.1 : 1 | `#6e9d0e` 5.2 : 1 |
| Neutral | `#9c9c9c` | 6.1 : 1 | 6.9 : 1 | `#8a8a8a` 4.8 : 1 |

- Every text passes 7 : 1 and every square 4.9 : 1 or more, where 3 : 1 is the floor for a marker. The light values would already pass 3 : 1 on the dark sheet, but Sleep and Drinks only just; that is why all eight were lifted.
- The cost of lifting them is hue distance. Gym stays 48 or more (ΔE, CIE76) from every other accent and from the positive green, which keeps the rule of `visual-reference.md`. But Heart and Social are now 34 apart, against 52 in light; Sleep and Heart 37, against 45; Body and Learning 35, against 38. Those three pairs are the ones to look at before a dark palette is fixed.
- The positive green and the Activity green are 16 apart in dark and 20 in light. They never share a role (one is text, one a square), in either theme.
- Decorative lines are below 3 : 1 by intent, as in light: hairline 1.2 : 1 and bar track 1.3 : 1 against the sheet. The filled part of a bar is 11.1 : 1 against its track.
- This is a rendition of one page, not a token set. Hover, focus, the entry panel, the charts of the other pages and the gym figures were not drawn.

---

## Recommendation

**Direction A.**

- It is the only one that answers the brief's word, calmer, without a second thought. Once the duplicates are removed, A sets what is left on one surface with no tint and no box, and the score still leads.
- It finishes what direction A of exploration 01 started. That exploration took the boxes out of the top of the page and left nine tinted cards at the bottom. Here they go too, and the rule becomes simple enough to state in one line: one sheet, hairlines, squares.
- It is the smallest build and the safest in dark, where it needs no tint at all.
- Its weakness is real: the day row is a plain table line. I think that is the right price on this page, whose job is to be read in a few seconds every day.

When to choose otherwise:

- **B** if the page is used mostly on the phone, or if pressing a card to log is the main gesture. It is the best at 390 px and the most familiar. It is also the one that will feel busy again after two more modules.
- **C** if the project lead wants Today to tell the story of the day and not only its figures. It is the most interesting image and the most work, and it needs a rule for colliding labels and a time on every drink before it is built.

One thing I would take from C into A later, on its own: the seven weekday marks in the week row. They cost little, they fit beside the figure, and they say on which days the kilometres and the drinks fell. Not in the first build.

## What a later spec would need (for A)

1. **Sheet.** Add the week and the day as the third and fourth lines of the sheet; remove the two page-level sections. `visual-reference.md` says today that they "sit directly on the page": that sentence changes.
2. **Leave Today.** The "Running · 12 weeks" chart and its query; the "Alcohol energy" bar.
3. **KPIs.** Remove "Weight" and "Alcohol this week". Add "Active energy" (active kilocalories and intensity minutes of the Garmin day), or keep Weight in its place: the decision above.
4. **Week row.** Four cells in this order: weight journey, running, alcohol, gym. New: a gym cell (sessions against the weekly goal, sessions over 30 days). Changed: the journey line shows the week's change; the alcohol line carries the comparison with last week; labels lose "this week", which the heading already says.
5. **Day row.** A strip of nine cells in place of the nine cards: title, value, one detail, no tint. New details: bed and wake times, run start and end, lowest and highest heart rate, routine name with start, sets and duration. The sleep score, the steps and the resting heart rate leave the row. Each cell stays a button to its section of the entry panel, with a visible focus.
6. **Empty cells.** Hatching and "Not logged" or "No Garmin data"; "No outing" plain.
7. **Widths.** Decide whether cells follow their text (as drawn) or keep fixed shares. Decide what the day row does between 768 and 1,600 px, where nine cells do not fit: I drew only 1,920 and 390.
8. **Mobile.** Week 2 × 2, day as a scroller inside the sheet, with a visible cue that it scrolls.
9. **Type.** The day value is drawn at 15/500, which is not a token; choose 14 or 16, or add it.
10. **Tests and style guide.** The day-card layout tests, the week recap tests and the Today section of the style guide follow.
11. **Dark theme.** A separate decision: a token set and an ADR, starting from the table above and from the three close pairs.

## Limits of this exploration

- **Browser.** Drawn as static HTML and captured in headless Microsoft Edge 157 only, at 1920 × 1080 and at 390 px wide. No real phone, no other browser, no width in between.
- **States.** No hover, focus, loading or error state was drawn. Scrollers are shown at their start position.
- **Demo oddities.** The workout (19:15) falls during "Dinner at Mum's" (19:00) and the timer was copied from a screenshot taken between 17:26 and 17:30, before the evening entries. The data is generated; I did not rearrange it.
- **Timeline.** No "now" marker was drawn in C, for the same reason. A real one would be worth having.
- **Icons.** The navigation icons are redrawn approximations of the Solar set.
- **Files.** The pages and the scripts that produced the images were temporary and are deleted; only the images and this file remain.
