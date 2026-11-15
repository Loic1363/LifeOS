# Design exploration 01 — Today

Three visual directions for the Today page, each drawn as a complete page with the content of Friday 13 November 2026 as it appears in `docs/reports/0015-alcohol-in-drinks/today-1920.png`. Nothing in the application was changed.

| Direction | Desktop 1920×1080 | Mobile 390 px | Close-up ×2 |
|---|---|---|---|
| A — One sheet | `direction-a.png` | `direction-a-mobile.png` | `direction-a-detail.png` |
| B — The ruler | `direction-b.png` | `direction-b-mobile.png` | `direction-b-detail.png` |
| C — The clock | `direction-c.png` | `direction-c-mobile.png` | `direction-c-detail.png` |

## What the three share

- **Starting point.** The current page has 17 bordered boxes of equal weight (2 hero cards, 6 KPI cards, 2 week cards, 7 day cards), 6 coloured badges, and its largest figure is only about twice the size of the KPI figures. Each direction keeps the content and removes boxes and badges until one thing leads.
- **Deltas without badges.** A change is plain text; only the number takes a colour, green or red, and only when it means something. "So far today" is ordinary muted text.
- **Area colours stay markers.** The colour squares are the only place the area colours appear, apart from the tinted day cards in A and C.
- **Empty means hatched.** "Learning, not tracked yet" and "Mood and energy, not logged" use the hatching of `inspiration/calendar-week.png` instead of an empty grey bar.
- **Figures.** The current page sets every number in tabular figures, which opens gaps around the 1s ("1 1.9 of 20 km"). All three use proportional figures in text and keep fixed widths only where digits change in place.
- **The alcohol-free timer.** Always three units, dropping the smallest as it grows: `5 h 12 min 08 s`, then `3 d 4 h 12 min`, then `2 mo 3 d 4 h`. Each unit sits in a fixed-width slot so nothing shifts when a digit changes. The label is "Alcohol-free for" and the record reads "Longest stretch".
- **Timer values are illustrative.** The page shows 3 beers on Friday, so the timer is drawn a few hours in: last drink at 16:28, page seen at 21:40:08, longest stretch 18 d 4 h from 6 to 24 October. No such data exists yet. A timer that is live to the second needs a time on each alcoholic drink; today a drink only has a day.
- **Motion rules.** Nothing moves while the page is idle except the timer. Every transition is removed when the system asks for reduced motion; the timer still updates, without animation.

---

## Direction A — One sheet

**Idea.** The layout of today, with the hierarchy fixed. The score card, the six KPI cards and the milestone card merge into one white sheet divided by hairlines, the way the calendar reference divides its grid. The score becomes four times larger than any other figure, and the timer takes the top of the right column, where the eye lands second.

**Typography.** Onest only, weights 400, 500 and 600. Score 132 px, timer 48 px, KPI figures 30 px, section titles 16 px, text 14 px, notes 13 px. Five sizes instead of the current cluster between 12 and 16 px.

**Colour.** Page `#fbfbfb`, sheet white, hairlines `#e9e9e9`, ink `#141414`, muted text `#7b7b7b`. Bars and the current running week in ink. Green `#1a7d4a` and red `#c4391d` only on delta numbers. Day cards keep their tint and their 3 px accent edge.

**Spacing.** 8 px base. Sheet padding 40 to 48 px, 52 px between the three zones of the score, 40 px between sections. Radius 14 px on the sheet, 8 px on controls and day cards. The vertical hairlines between KPIs stop short of the edges so the strip reads as one row, not six cells.

**Motion.**
- Timer: the seconds change in place with no animation. When the minute or the hour changes, the digits that changed cross-fade in 150 ms. This is the quietest of the three.
- First load of the day: the pillar bars and goal bars grow from zero in 400 ms (ease-out, 60 ms apart) and the history line draws left to right in 600 ms, ending on its dot. Later visits the same day show the page at rest.
- Changing day: figures cross-fade in 120 ms; the sheet does not move.
- Hovering or focusing a pillar opens its criteria in a small panel that fades in over 120 ms.

**What changes compared with the current page.**
- Bordered boxes: 17 → 1 sheet, plus 7 tinted day cards without outline. Badges: 6 → 0.
- Score 132 px instead of about 50 px; pillars and history unchanged in content.
- New timer block at the top of the right column; milestone and records below it in the same column.
- The week recap and the running chart lose their cards and sit directly on the page.
- Same grid, same order, same components: this is mostly a change of design tokens and card styles.

---

## Direction B — The ruler

**Idea.** The page reads top to bottom like a statement. The score stands alone in a very large serif figure beside its 26-week history, and the three pillars become one ruler of 1000 points across the full width: Health takes 400 of it, Learning 300, Social 300, each filled to its points. Below, four quiet columns replace the cards: latest figures as a table, this week, running, and what is ahead. There is no box anywhere on the page.

**Typography.** Two families. Newsreader (regular, with its optical sizes) for every figure and for the date; Onest for labels, text and controls. Score 224 px, timer 68 px, KPI and milestone figures 28 to 30 px, secondary figures 20 to 22 px, text 14 px. The serif gives the numbers a voice the labels do not have, so a figure is recognisable before it is read.

**Colour.** White page and white sidebar, hairlines `#e6e6e6`, ink `#141414`, muted `#767676`. The only colours are the area squares and the delta numbers. No tinted surface at all, including the day entries.

**Spacing.** 60 px gutters between columns, 50 px between bands. Bars have square ends, 7 px for the ruler and 3 px for goals. Radius only on controls (6 px). Each column starts with a 15 px heading over a hairline; rows of the figures table are 48 px high.

**Motion.**
- One orchestrated moment on first load of the day: the ruler fills from left to right as a single movement through its three segments in 700 ms (ease-out), while the score counts from its value 30 days ago (524) to 617 and the history line draws to its dot. Nothing else animates on entry.
- Timer: only the digits that change move. The old digit slides up by its own height and fades while the new one rises into place, 240 ms, ease-out: the seconds every second, the minutes once a minute. After 24 hours, when seconds leave the display, a 1 px hairline under the last unit fills over each minute and starts again, so the timer still reads as alive.
- Hovering or focusing a ruler segment splits it into its criteria (for Health: sleep, alcohol, running, weight), each as wide as its maximum points, in 200 ms.
- Changing day: the figures of the table cross-fade in 120 ms; the hero does not move, since it always shows the current state.

**What changes compared with the current page.**
- Bordered boxes: 17 → 0. Badges: 6 → 0.
- Three separate pillar bars become one proportional ruler, which also shows what the bars hide: how much each pillar weighs in the total and how much room Learning will add.
- The six KPI cards become a six-row table: label, figure, change. "4 of 5 alcohol-free days" appears once, in the weekly alcohol goal, instead of twice.
- The history chart is twice as wide and gains three reference lines (400, 500, 600).
- The timer has its own column in the hero, separated by one hairline, with the start time and the longest stretch at its foot.
- Day cards become seven plain entries on one line under a hairline.
- The date becomes a title ("Friday 13 November"); the day controls lose their borders; the active sidebar item is marked by a 2 px ink bar instead of a white pill.

---

## Direction C — The clock

**Idea.** The timer becomes the page. It sits in the only dark surface of the interface, in very large light figures, with one line beneath it that runs from the start of the current stretch to the longest one. Dark means "live": the same rule that already makes the current week the only dark bar in the running chart. The score moves to a right-hand column with the milestone and the records, as the long view beside the present.

**Typography.** Host Grotesk only, weights 400 to 600. Timer 152 px at weight 400 with units at 40 px in grey; score 104 px at 500; KPI figures 36 px; section titles 17 px; text 14.5 px. Wide, open figures that stay calm at clock size.

**Colour.** White page, sidebar `#f6f6f6`, one ink panel `#141414` with white figures and grey `#8c8c8c` units and captions. Area squares as markers; on the dark panel the Drinks blue is lightened to `#5aaae6` to stay visible. Day cards keep their area tints, without the accent edge.

**Spacing.** Rounder than today: 20 px radius on the panel, 14 px on day cards, pill-shaped controls. Two columns, 1128 px and 400 px, separated by 48 px and one hairline. 32 to 34 px between blocks. KPIs stand bare in a row with no dividers. Bars are 6 px with round ends.

**Motion.**
- Timer: the seconds cross-fade in place in 120 ms. Figures this large do not slide or flip; movement at that size would be the loudest thing on the screen.
- The dot on the stretch line moves continuously towards the mark of the longest stretch. It is too slow to see, but its position is always true. When the current stretch passes the record, the line is fully white, the mark travels with the dot and the caption becomes "Longest stretch, still going".
- When a unit is added (at 24 hours, at one month), the three units shift left by one slot in 300 ms and the new unit fades in.
- When an alcoholic drink is logged, the figures fade to zero in 400 ms and the dot returns to the start. No red, no shake, no message: the stretch that ended is kept as a record candidate and the clock simply starts again.
- No entrance animation anywhere; goal bars grow in 300 ms the first time they are seen.

**What changes compared with the current page.**
- Bordered boxes: 17 → 0, with one dark panel and 7 tinted day cards. Badges: 6 → 0.
- The focal point is the timer, not the score. The score keeps its pillars and history but takes a quarter of the width.
- Structure: a main column (timer, KPIs, week, day) and a long-view column (score, milestone, records) replace the four full-width rows.
- KPIs lose their cards and dividers entirely.
- New typeface, rounder shapes, pill controls.
- On mobile the dark panel opens the page, followed by the score.

---

## Recommendation

**Direction B, with the stretch line of C added to its timer.**

Why B:

- It is the only direction whose main device carries information the current page does not show. The ruler makes the score legible as a sum: 400 + 300 + 300, how full each part is, and the 300 points still waiting behind Learning. The score is the one number LifeOS was built around (ADR-0016), and B is where it is explained by the layout itself and not by three bars beside it.
- It solves the stated problem most completely. No box and no badge is left, and the page is still easy to scan, because the figures table and the column headings do the work the card borders were doing.
- The serif figures are what moves it furthest from a generated look, at a low risk: the interface text stays in Onest, so the sidebar, the panels and the other pages do not have to change on the same day.
- The timer gets what was asked for it: a prominent place, in the hero, second in size only to the score, and a calm one, with space around it and nothing coloured.

Why not the others first:

- A is the right fallback. It is a real improvement for little work, and nearly all of it is tokens and card styles. But it remains a grid of cells, and in a month it would still look like the page of today, only tidier.
- C is the most striking image and the best timer, but it changes what the page is about. The largest element would be a count that restarts after every drink, on the evenings when it reads "5 h" as much as on the good ones, and the score would become a side column. If the timer is the first thing the project lead wants to see every morning, C is the answer; that is his call, and it is the one question I would settle before building anything.

What I would take from C into B: the line under the timer that places the current stretch against the longest one. It gives the record a shape, and it fits in B's timer column between the figures and the two lines of facts.

Two things to decide before a spec:

1. A time on each alcoholic drink, without which no direction can show a live timer.
2. Whether a second typeface is accepted. `visual-reference.md` currently says one typeface; B needs that line changed, C replaces Onest altogether, A changes nothing.
