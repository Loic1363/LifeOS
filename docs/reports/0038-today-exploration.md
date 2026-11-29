# Report 0038 — Today page: content audit and seven design directions

## Status

Complete. The five acceptance criteria are met; one unit test needed a second run (see "Checks").

- **Where to look.** `docs/design/explorations/06-today-redesign/summary.png` shows the seven directions side by side. Each direction has three images beside it: `direction-N-name.png` (1920 × 1080, busy day), `-full.png` (full page) and `-quiet.png` (quiet day). `README.md` in the same folder describes each direction in detail.
- **My recommendation.** Direction 7, which is direction 3 (the task list) redrawn in a light look close to the references. If you do not want a new look decided now, direction 3 as it stands, in the two existing themes.
- **What I need from you.** A choice of direction, and with it three rules that are yours to set: what counts as "to do", what goes to "to watch", and whether the four key figures are weight, sleep score, running of the week and the alcohol-free stretch. They are listed under "Decisions for the implementation spec".
- **Nothing in the application changed.** No file under `apps/`, `packages/`, `infra/`, `config/` or `tools/` was edited; the only files written there are the build outputs and the generated database client that `npm run build` rewrites, both ignored by the repository. The new files are the spec, this report, and the folder `docs/design/explorations/06-today-redesign/`.
- **Your processes and data.**
  - Nothing listened on port 4000 at 11:25 and nothing does now. Port 4000 was never queried. `.env` was never opened or printed.
  - `lifeos` was not touched. `lifeos_test` on your development server was emptied by `npm run test:integration`, as always. The demo data lived in a scratch PostgreSQL container of mine on 5433, now removed, with my API on 4100, my web server on 5174 and the headless browsers.

`docs/reports/0038-progress.md` was updated during the work. It is folded into this report and deleted.

## Choices

Read these first: each one could have gone another way.

1. **The busy day is today's demo data, shown at 21:40.** The seed gives Sunday 29 November 2026 five plans, a run, an outing, a workout and two calendar entries, which is the busiest day it can offer. I drew the page at 21:40 so that every seeded entry is in the past. All figures were read from the application running on the seeded data.
2. **The quiet day is constructed.** Saturday 5 December 2026 at 09:10: nothing planned, nothing logged, only the night from the watch. The seed has no such day, so its figures continue the seeded week by hand. The application did not compute them.
3. **Nothing is left to log on the busy day**, because the seed logs everything. The "not logged" states are therefore shown by the quiet day only.
4. **One direction is drawn in Default Dark: direction 3.** The spec asks for distinct art directions and for a seventh "in a light theme close to the references". I read it as: six directions built on the current tokens, one of them on the dark set, and the seventh as a new light look. Direction 3 took the dark set because it is the one I expected to rank first, so that you see the strongest structure both in dark (3) and in light (7).
5. **Direction 7 is not a pure recolouring of direction 3.** The references put key figures in a strip of cards with a change badge. Direction 7 does the same: weight, sleep score, running and the alcohol-free stretch leave the list for four cards. Its list is therefore shorter than that of direction 3.
6. **Five things are shown that Today does not show now.** All exist in the API already: the gym sessions of the week (Gym page), the points of each score criterion (today on hover only), the first plan and event of tomorrow (direction 2), the weekly goals not reached yet as progress (quiet day), and an alert built from two sentences of the Sleep and Heart pages (direction 6). No direction needs an API change.
7. **"Each piece of information appears once" is checked by a counter.** The day is 35 facts in one file; the generator reports any fact a page reads twice. None is. Two echoes are derived and kept: "8 km or more" (the plan) beside "10 km" (the run), and "Under 100 kg, 1 kg to go" beside "101 kg".
8. **The tools are kept in the exploration folder**, as explorations 02, 04 and 05 did, not deleted as 01 and 03 did, so that the chosen direction can be rebuilt and measured when it is implemented. They include the application shell as taken from the running application.
9. **The capture script is a copy of exploration 05's**, with its comments removed (rule 2) and full-page capture added. The icons are the real Solar Linear icons, drawn from the installed package, not redrawn as in earlier explorations.

## Deviations

1. **Full-page images.** Six of the seven pages end above 1080 px, so their `-full.png` is the same picture as their 1920 × 1080 image. Only Focus scrolls (1375 px). I kept the 21 files so that every direction has its three images, as the spec lists them.
2. **Rule 9 on the mockups.** Every direction uses the custom properties of the themes. The values that are not tokens are listed per direction in the README; direction 7 adds thirteen (a ground, a line, a radius, a shadow, three group tints, two mark colours, four sizes).
3. **Rule 12.** The progress file was written at the start (11:30) and rewritten once, after the first full set of images (11:57), not after each of the six phases: the drawing phases ran into one another.

## Part A — Content audit

### Every element of the current page

Frequency: G = daily glance, A = daily action, W = weekly, R = rarely. The request behind each element is given by its path under `/api`.

| # | Element | What it shows | Source | Use | Same information also in | Destination |
|---|---|---|---|---|---|---|
| 1 | Date and day controls | The day shown; previous, today, next; jump to a date | `/days/default` | G, R | — | Kept |
| 2 | "Log day" | Opens the entry panel | `/days/:date` | A | The six manual day tiles open the same panel | Kept, with the state of the log beside it |
| 3 | Save note, load alert | A failed save; "Couldn't load this day" | — | R | — | Kept |
| 4 | Score | 831 / 1000 | `/score` | G | — | Kept |
| 5 | Score change | +126 over the last 30 days | `/score` | G | — | Kept |
| 6 | Build-up note | Only after a fresh start | `/fresh-start` | R | — | Kept, when it applies |
| 7 | Three pillars | Health 346 / 400, Learning 220 / 300, Social 265 / 300, criteria on hover | `/score` | W | Each criterion restates an area shown below | Kept; the criteria become visible where there is a panel |
| 8 | Score history | 26 weeks as a line | `/score/history` | W | — | Kept small, or moved to the score panel |
| 9 | Alcohol-free timer | Time since the last drink, to the second | `/alcohol-free-stretch` | G | 14, 21, 23, 30 | Kept as the one alcohol item; 14 and 21 merge into it |
| 10 | Longest stretch | 12 d 23 h, with its dates | `/alcohol-free-stretch` | R | — | Moved to the Drinks page |
| 11 | "Edit last drink" | Opens the drinks of the last drinking day | — | R | 30 | Moved to the entry panel |
| 12 | Next milestone | Under 100 kg, 1 kg to go, about 12 days | `/weight-plan` | W | 13, 20, 26 | Kept, under "what needs attention" or with the weight |
| 13 | Metric: weight | 101 kg, 0.6 kg down this week | `/days/:date`, `/weeks/:week` | G | 12, 20, 26 | Kept as a key figure; merged with 26 |
| 14 | Metric: alcohol this week | 2 drinks, 4 fewer than last week, 6 of 5 alcohol-free days | `/weeks/:week` | W | 9, 21, 23, 30 | Merged with 9 |
| 15 | Metric: sleep score | 63, 18 below the 7-day average | `/garmin/days` | G | 27 | Kept as a key figure; merged with 27 |
| 16 | Metric: steps | 20,709 so far today | `/garmin/days` | G | 28 on a day without a run | Moved to the Activity page (kept in direction 4) |
| 17 | Metric: resting heart rate | 56 bpm, level with last month | `/garmin/days` | W | 29 | Moved to the Heart page; an alert when unusual |
| 18 | Metric: streak | 21 days, 7 days logged this week | `/streak`, `/weeks/:week` | W | 19 | Merged into the state of the log |
| 19 | Records | Longest run, best sleep score of 30 nights, longest logging streak | `/records` | R | 18, 28 | A record set today becomes a mark on its item; the list moves to Milestones |
| 20 | Week: weight journey | 10.5 kg lost of 31.5, 21 kg to go | `/weight-plan` | W | 12, 13, 26 | Moved to the Body page |
| 21 | Week: alcohol | 2 of 7 max, 6 of 5 alcohol-free days | `/weeks/:week`, `/goals` | W | 9, 14, 23, 30 | Merged with 9 |
| 22 | Week: running | 26.1 of 20 km, 4 runs | `/garmin/running-weeks`, `/goals` | W | 24, 28, the "Long run" plan | Kept as a key figure |
| 23 | Week: alcohol energy | 430 kcal, about 0.06 kg | `/weeks/:week` | R | 9, 14, 21, 30 | Moved to the Drinks page |
| 24 | Running · 12 weeks | Twelve bars against the goal, or "No run in these 12 weeks" | `/garmin/running-weeks` | W | 22 | Moved to the Activity page |
| 25 | "Edit goals" | Opens the goals panel | `/goals` | R | — | Moved to the area pages and Plans (kept in direction 2) |
| 26 | Day tile: weight | 101 kg | `/days/:date` | G, A | 12, 13, 20 | Merged with 13 |
| 27 | Day tile: sleep | 6 h 28 min, 01:10 to 07:46 | `/garmin/days` | G | 15 | Merged with 15 as its second line |
| 28 | Day tile: run or activity | 10 km, 5:26 /km, 09:30 to 10:24; or the steps | `/garmin/activities` | G | 16, 19, 22 | Kept once, with the plan it fulfils |
| 29 | Day tile: heart | 52 to 167 bpm | `/garmin/days` | R | 17 | Moved to the Heart page |
| 30 | Day tile: drinks | No alcohol; water 2.5 L, coffee 4 cups | `/days/:date` | G, A | 9, 14, 21, 23 | Kept as a line of the log; alcohol said once |
| 31 | Day tile: social | Museum of fine arts, 10:45 to 12:45, with Ines | `/days/:date` | G, A | — | Kept as a line of the log |
| 32 | Day tile: learning | 2 episodes in English, 30 pages | `/learning/days/:date` | G, A | The weekly plans of 35 | Kept; beside its weekly goal where there is one |
| 33 | Day tile: gym | Core and legs, 19:15, 9 sets, 20 min | `/gym/days/:date` | G, A | — | Kept as a line of the log |
| 34 | Day tile: mood and energy | Mood 4/5, energy 3/5 | `/days/:date` | A | — | Kept as a line of the log |
| 35 | Today's plans | One tile per occurrence due or overdue, with its actions; "All plans" | `/plans/day` | A | 28, 32 when a plan is fulfilled by a run or by reading | Kept and moved to the top |
| 36 | "Nothing planned today · next: …" | One line when no occurrence is due | `/plans/day` | G | — | Kept |
| 37 | Agenda of the day | "Weekend in the Ardennes · 19:00 Dinner at Mum's" | `/calendar/occurrences` | G | — | Kept, near the plans |

The sidebar and the top bar are not part of the page and stay as they are. The entry panel and the reward dialog open over the page and are unchanged.

### What repeats

| Subject | Times | Where |
|---|---|---|
| Alcohol | 5 | Timer, metric, week bar, alcohol energy, drinks tile |
| Weight | 4 | Metric, next milestone, weight journey, weight tile |
| Running | 4 to 5 | Week bar, 12-week chart, run tile, "Longest run" record, and the "Long run" plan on a Sunday |
| Sleep | 3 | Metric, sleep tile, "Best sleep score" record |
| Logging | 3 | Streak metric, "days logged this week", "Longest logging streak" record |
| Heart | 2 | Metric, heart tile |
| Steps | 2 | Metric, activity tile on a day without a run |

The three stacked rows (metrics, this week, day tiles) are the cause: each walks through the same areas from another angle. Of the 37 elements, 24 say something another element says too.

### The new page in three questions

**1. What should I do now?**
- The plans due and overdue, each with its actions, first on the page.
- What is not logged yet, as things to do, with "Log day" where it is today.
- The agenda of the day and the next plan, as context.

**2. How am I doing?**
- The score, its change and its three pillars. The 26 weeks stay as a small line or move into the score panel.
- At most four key figures with their change: weight, sleep score, running of the week, alcohol-free stretch with the drinks of the week. They are the four Health criteria that move from day to day.

**3. What needs attention?**
- Alerts: an overdue plan (flagged where it stands, not repeated), a figure that is off, a week goal about to be missed.
- Records: only one set today, as a mark on the item it belongs to.
- Milestones: the next weight milestone with what is left and when.

Counted over the 37 elements: 22 are kept, several in a new form or place; 5 are merged into another element (14, 18, 21, 26, 27); 10 move to an area page, to the entry panel or to Milestones (10, 11, 16, 17, 19, 20, 23, 24, 25, 29). Nothing is dropped from LifeOS; what leaves Today already exists on its area page, except the list of records, which has no page yet.

## Part B — The seven directions

All seven keep the sidebar, the top bar, the date with its controls and "Log day" where they are. All seven remove the weight journey, the alcohol energy, the 12-week chart, the longest stretch and the permanent list of records from Today, and merge the alcohol elements into one item and the weight elements into one item. Only what differs is listed below.

Effort is a rough count of working days for the web application, with tests and style guide, phone layout not included. No direction needs a change in the API or the database.

### 1 — Focus

**Idea.** One column and one card: "Now" is the single most pressing thing, with its actions at full size. Everything else is a quiet line under it, in a fixed order.

- **Removes or merges.** The six day tiles become six marks: their values are no longer on the page. Sleep duration, steps, heart rate and the gym week are absent. 19 of the 35 facts are shown.
- **Strengths.** It is the only direction where "what should I do now" has one answer and not a list. The calmest page. The quiet day reads as well as the busy one ("Weigh in").
- **Weaknesses.** It hides the day: to see what was logged you open the panel. The score starts at 724 px, low on the screen. More than half of a wide screen stays empty. One rule decides what "now" is, and the page is only as good as that rule.
- **Cost.** A "now" card and its rule, a queue list, figure rows, the log marks; the score block reuses existing parts. Four size values. About 3 days.

### 2 — Agenda

**Idea.** The day is read as time: what has an hour sits on a line of hours in calendar blocks, what has none sits above it or in a right panel. Empty stretches shrink to a hatched strip, so a quiet day is three lines and not an empty grid.

- **Removes or merges.** The run and the "Long run" plan are one block. Sleep score and sleep times are one block. Score history, steps and heart rate are absent. 26 facts.
- **Strengths.** It shows what no other direction shows: when things happened and what comes next. It speaks the language of the Calendar page. The right panel holds the score and the log without competing with the line.
- **Weaknesses.** It depends on times, and the day has few: weight, drinks, learning and mood have none and fall into the panel. Plans without an hour, which are most plans, sit above the line and not on it. It is the most coloured light direction. The demo already shows two entries overlapping.
- **Cost.** A day line (entries, compressed gaps, overlaps, "now"), a lane for plans without an hour, a panel in three sections, a wider calendar request for tomorrow. Three size values. About 6 to 7 days, the largest.

### 3 — Task list

**Idea.** Three groups in one sheet, "To do today", "To watch" and "Done", every item one line with the same columns. The score sits in a right panel with its pillars and every criterion.

- **Removes or merges.** Metrics, week bars and day tiles become lines of one list; a figure sits in one group according to its state. A weekly plan and what was read or watched today share a line. Steps and heart rate are absent. 26 facts.
- **Strengths.** It maps the three questions onto the page directly. It scales: a sixth plan or a new module is one more line. It is the cheapest structure to build and close to the Plans page, which already groups lines under tinted headings. It works unchanged in both themes. The score panel finally shows the criteria that are hidden on hover.
- **Weaknesses.** It is a table: orderly, not expressive. Figures and tasks are different things in the same columns, and a figure that moves from "To watch" to "Done" changes place from one day to the next. Sixteen lines on a busy day is a lot of same-size text.
- **Cost.** A grouped list (bar with count, line), a chip, the three rules of classification, a score panel; all colours are existing tokens. Five size values. About 4 to 5 days.

### 4 — Bento

**Idea.** A grid of twelve columns where each area is one tile in its own tint and appears once, sized by importance: the score and the plans large, drinks and weight beside them, the rest smaller.

- **Removes or merges.** One tile per area replaces a metric, a week bar and a day tile. It keeps steps and heart rate. 29 facts, the most.
- **Strengths.** The most familiar: nobody has to relearn the page. Each area is found by its colour. Each tile is an obvious thing to press. It handles the quiet day well by dropping the tiles with nothing to say.
- **Weaknesses.** It is still a dashboard: "what should I do now" is one tile among twelve, and nothing leads but the score. In a strict grid a tile is as tall as its row, so the score and plans tiles carry about 60 px of air on the busy day. Nine tints at once is the look the earlier explorations moved away from, and each needs checking on dark.
- **Cost.** A grid with spans, nine area tiles, the rule that drops or merges tiles on a quiet day. One radius (20 px). About 4 to 5 days.

### 5 — Editorial

**Idea.** The day is told in sentences: a lead at 44 px says what is left to do, eight short paragraphs say how each area went, with the figures in ink. The score is the one giant figure, with a single ruler of 1000 points for the three pillars.

- **Removes or merges.** Every box, tint and bar except the ruler. An area is one paragraph. Score history and heart rate are absent; the record is a clause. 25 facts.
- **Strengths.** The most distinctive, and the furthest from a generated dashboard. A sentence can say what a cell cannot ("your longest run", "past the goal"). The ruler shows the score as a sum.
- **Weaknesses.** Reading is slower than scanning: a figure has no fixed place. Actions sit awkwardly under prose. Every sentence needs all its cases (no run, one plan or five, no watch data), which is where the work and the bugs would be. The briefs run to 1030 px on a busy day.
- **Cost.** Sentence builders with their tests in the format layer, a ruler, two text styles (44 / 52 in weight 500, 24 / 32 in weight 400) and three sizes. About 5 to 6 days, most of it in wording.

### 6 — Command center

**Idea.** A strip with the score and four key figures, then a board of three columns: "To do", "In progress", "Done". A pale alert line appears between them only when something is off.

- **Removes or merges.** Six metrics become four figures beside the score. Week bars become cards with a bar under "In progress". Day tiles become one card, "Logged today". Sleep times and steps are absent. 26 facts.
- **Strengths.** The clearest "how am I doing": score and figures on one line at the top. Cards carry real buttons. The alert is the only direction's answer to "what needs attention" that is impossible to miss. Close to one of the references.
- **Weaknesses.** Columns are rarely balanced: on the quiet day "Done" holds one card beside four. "In progress" is a forced fit for a life tracker: a milestone and a streak are not tasks. Cards use more height per item than lines. The plans start at 386 px, the lowest of the seven.
- **Cost.** A strip (existing metric cards), a board, three kinds of card, the alert rule, the same classification as direction 3. No new colour. About 5 days.

### 7 — Light

**Idea.** Direction 3 in a light look close to the references: white panels with a soft shadow on a slightly grey ground, tinted group bars, area pills. Following the references, the four key figures leave the list for a strip of cards with a change badge.

- **Removes or merges.** As direction 3, with the four figures in cards and not in lines; the list keeps only things to do, to watch and done. 26 facts.
- **Strengths.** It answers the weakness of direction 3: figures and tasks no longer share columns, and the list is shorter (12 lines on the busy day against 16). It is the closest to what the references share: a strip of figures with a change, grouped lists with a count, chips, a panel at the right, soft tints. The black "Done" button makes the action of a line obvious.
- **Weaknesses.** It is a new look, not only a new page: shadow, radius, ground and group tints differ from every other page of LifeOS, so either the other pages follow or Today stands apart. The plans start lower (333 px) because of the strip. A dark version is not drawn.
- **Cost.** Direction 3, plus four figure cards (the change badge exists), plus the look: thirteen new values, which belong in a theme and therefore need a decision recorded as an ADR. About 4 to 5 days for the page and 2 to 3 for the look.

### Side by side

| | Answers "what now" | Score position | Facts shown | Plans start at | New values | Effort |
|---|---|---|---|---|---|---|
| 1 Focus | One thing | 724 px, in the column | 19 | 174 px | 4 | 3 d |
| 2 Agenda | A lane above the line | 143 px, panel | 26 | 142 px | 3 | 6 to 7 d |
| 3 Task list | First group | 174 px, panel | 26 | 175 px | 5 | 4 to 5 d |
| 4 Bento | One tile of twelve | 142 px, largest tile | 29 | 142 px | 2 | 4 to 5 d |
| 5 Editorial | The lead sentence | 162 px, right column | 25 | 162 px | 5 | 5 to 6 d |
| 6 Command center | First column | 175 px, strip | 26 | 386 px | 0 | 5 d |
| 7 Light | First group | 174 px, panel | 26 | 333 px | 13, plus the 5 of direction 3 | 6 to 8 d |

### Ranking

1. **7 — Light.** The structure that fits the three questions best, with its one real weakness removed, in the look you pointed to. It costs a decision about the look of LifeOS as a whole, and that is the reason to choose it knowingly and not by default.
2. **3 — Task list.** The same structure without that decision. It can be built now with existing tokens and both themes, and direction 7 could follow later as a theme.
3. **6 — Command center.** The best top of page of the seven. The board under it is weaker than a list for this content: unbalanced columns, and an "In progress" that is a stretch.
4. **2 — Agenda.** The most informative picture of a day, and the most work. It would be first if most of the day had times; today it has few, so half the day lives in the panel.
5. **1 — Focus.** The right idea for a phone and for the morning, too thin for a 1920 px screen: it answers the first question well and the two others late.
6. **4 — Bento.** Well made and familiar, but it is the current page tidied. It keeps the problem named in the spec: nothing says what to do now.
7. **5 — Editorial.** The one I would most like to read once, and least like to maintain. Sentences are costly to get right in every case, and a daily page is scanned, not read.

What I would take from the others into the chosen one: the alert line of direction 6, which works above any layout; the "now" card of direction 1 as the phone version of the first group; the ruler of direction 5 if the score panel ever needs to be smaller.

## Part C — Images

22 images in `docs/design/explorations/06-today-redesign/`: three per direction and `summary.png` (1920 × 882). They were built as static pages from the installed fonts and icons and from the custom properties of the themes, inside the real application shell, and captured in headless Microsoft Edge with the script of exploration 05.

Measured in the browser on the 14 pages (seven directions, two days):

| Rule | Result |
|---|---|
| Text cut, or anything outside the content frame | None |
| Plans, or "Nothing planned today", end above 1080 px | Yes in all 14; the lowest ends at 766 px (direction 6, busy day) |
| "Log day" visible without scrolling | Yes in all 14, at 89 to 121 px |
| Score visible without scrolling | Yes in all 14; the lowest ends at 944 px (direction 1, quiet day) |
| A fact read twice within a page | None |
| Sidebar and top bar | The application's own markup and rules |

## Checks

Run from the repository root on Sunday 29 November 2026, after the last change to the tools. No application file was changed at any point, and `docs/` is outside lint and formatting.

| Command | When | Result |
| --- | --- | --- |
| `npm run build` | 11:59 | passes |
| `npm run lint` | 11:59 to 12:00 | passes, no error and no warning |
| `npm run format:check` | 12:00, and again at the end | passes |
| `npm run test` | 12:00 to 12:01 | **one web test failed**: contracts 26 files / 391 tests, api 248 / 3841 and 2 skipped, web 151 of 152 files and 3033 of 3034 tests, updater 11 / 199, release 1 / 18 |
| `npm run test:integration` | 12:01 to 12:02 | 31 files / 359 tests |
| `npm run test`, second run | 12:03 to 12:04 | passes: contracts 26 / 391, api 248 / 3841 and 2 skipped, web 152 / 3034, updater 11 / 199, release 1 / 18 |

**The failed test.** `apps/web/src/features/settings/ThemeChoiceProvider.test.tsx`, "puts the earlier theme back and says so when the save fails": it expected the theme to be `default` and read `default-dark`. It passed on the second run with nothing changed in between. The test reads the theme right after the error message appears, in two separate steps, so it can catch the moment between the two. I did not touch it: it is application code, outside this task. My notes from earlier tasks do not mention it failing before; it deserves a look in a later task.

The two skipped API tests are the ones that cannot run on Windows (Report 0032).

## Decisions for the implementation spec

1. **The direction**, and for direction 7 whether its look becomes a theme of its own or replaces Default.
2. **The four key figures.** I drew weight, sleep score, running of the week and the alcohol-free stretch. Steps and resting heart rate leave Today in six directions out of seven.
3. **What is "to do".** Open plans, certainly. I also put the sections of the day not logged yet there: weight, drinks, mood and energy in every direction, learning too in direction 1. Outing and workout are never prompted, since "none" is a valid day.
4. **What is "to watch".** I used: a sleep score below its average, a week goal not reached, the next milestone, the alcohol-free stretch. The rule needs writing down, with its thresholds.
5. **Where the records go.** The list leaves Today; `docs/ideas.md` already names a Records page under Milestones.
6. **The longest stretch and "Edit last drink"** leave Today in all seven. They need a place on the Drinks page.

## Proposals for later specs

- A line for alerts above the page, in the manner of direction 6, whatever direction is chosen: it reuses the sentences the area pages already compute.
- The "now" card of direction 1 as the top of Today on a phone.
- Marking a plan done from the keyboard on the focused line.
- The points of each criterion visible on the Character or Achievements pages too, since they are hidden on hover today.
- A time on a weigh-in, if direction 2 is ever built: it is the one daily entry that could sit on the line of hours and does not.

## Observations

- `docs/specs/` has no file numbered 0037; the previous one is 0036.
- On the demo data the alcohol-free stretch starts at 02:00 on a night that starts at 01:10, and the workout of 19:15 falls inside a calendar event. Both come from the generator and are harmless; they only show on a timeline.
- The current Today page on the seeded Sunday shows five plan tiles in one row of 1624 px, and the row is full: a sixth plan would wrap. No direction here keeps a row of tiles for plans.

## Files

- `docs/specs/0038-today-exploration.md`: the spec, verbatim.
- `docs/reports/0038-today-exploration.md`: this report.
- `docs/design/explorations/06-today-redesign/`: `README.md`, 22 images, and `tools/` (the generator, 2,900 lines of plain Node.js, and `tools/shell/`, the application shell as captured).

No other file was created or changed.
