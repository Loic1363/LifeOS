# Visual reference

The `inspiration/` and `references/` images named on this page are kept in `docs/private/` (private inspiration image, not published): see `docs/private-folder.md`.

## Primary reference
`inspiration/primary-areas-calendar.png` is the visual model of LifeOS. LifeOS is a life tracker, not a calendar: a calendar view is at most a secondary screen. What the reference defines is the identity: the sidebar with its colored areas, the surfaces, the cards and the restraint. `inspiration/primary-areas-calendar-full.png` shows the same screen at full height, at a lower resolution.

## Supporting references
- `inspiration/kpi-appointments.png`: KPI cards with a large number and a small delta badge compared with the previous period.
- `inspiration/task-lists.png` and `inspiration/grouped-tasks.png`: list density, counters in the sidebar, pill filters, pale tinted group headers.
- `inspiration/calendar-week.png`: hatched background for empty or unavailable cells.
- `inspiration/kpi-board.jpg`: KPI strip, thin progress bars, monochrome restraint, pale alert banner.
- `inspiration/life-goals.mp4`: chart style. A thin neutral line with a dashed vertical marker on the current point; neutral bars where the most recent ones are dark; a small segmented period switch; a Light / Dark / System switch.

## Mood
Calm, precise, light. Color carries meaning, never decoration. No gradients, no heavy shadows, no decorative illustrations, no default blue accent.

## Layout
- A narrow sidebar on a light gray surface, separated from the content by a hairline.
- Sidebar groups titled by a small Onest label in the muted colour. Each row is a small solid colored glyph followed by its label in dark gray. A group may end with a muted "+ Add …" row.
- A top bar with a search field, small icon buttons and a user chip.
- What follows the page while it scrolls, such as the section list of the style guide, sticks one page gutter below the top bar, the space it has at the top of the page, and scrolls on its own when it is taller than the window. A section chosen from that list opens at its top, level with the list; when its top is already in view, the page does not move.
- Toolbars made of pill selectors with chevrons, sometimes joined into segments.
- One primary action per screen: a black button with white text and a plus icon.
- Content on a near-white surface divided by hairlines.

## Area colors
Each area has an accent (sidebar glyph, card left edge, link text) and a tint (card background). Values were sampled from a compressed screenshot and will be refined by the design system.

| Reference area | Accent | Card edge | Tint |
|---|---|---|---|
| Personal | #ef6818 | #d25917 | #fdf6ed |
| Work | #f20575 | #bf196a | #fdf0f7 |
| Family | #bf59c6 | #9d37a4 | #faf2fc |
| Health | #664af8 | #5541ba | #f3f1ff |
| Social | #136cb2 | #076dc3 | #eef8fe |
| Fitness | #139c7e | #168677 | #f1fdf9 |
| Unassigned | #efc10f | — | — |

Neutrals: sidebar #f7f7f7, top bar and column headers #fafafa, empty cells #fcfbfc, hairlines between #eeeeee and #f6f6f6, primary text near black, secondary text mid gray.

## Cards
Tinted background, a 3 px accent edge on the left, small radius, title in medium weight near black, secondary line in gray, the area square in the top right corner, links underlined in the accent color.

## Typography
All text uses Onest. Small section labels use Onest at a small size, weight 500, in the muted text colour. Numbers that line up use tabular figures. The exact sizes are design tokens (ADR-0012, ADR-0014).

## Icons
Areas are marked by small solid rounded squares in the area accent colour. Navigation and controls use Solar Linear icons in neutral colours (ADR-0008, ADR-0014).

## Charts and numbers
KPI cards show a large number, a label, and a delta badge against the previous period. Charts follow `life-goals.mp4`: thin lines, neutral bars, emphasis only on the current or most recent value, area colors when a series belongs to an area.

A chart of an area page carries one insight sentence in its header, on the title line and aligned right, in the muted colour; only its number is in ink, or in the positive or negative colour when the fact is good or bad. The period it is about has a small ink marker: a short tick above the bar, or a ring on the point. The sentence never adds height; on a phone it sits under the title (ADR-0027).

## Themes
A theme is a complete set of tokens (ADR-0030, `themes.md`). "Default" is the light look described on this page. "Default Dark" keeps its layout and its restraint on neutral dark surfaces: sidebar `#111111`, page `#161616`, sheet `#1e1e1e`, the sheet being the lightest surface as in light, ink `#f2f2f2`, and the primary button turned light with dark text. Its area accents are lifted for contrast (Body `#d86e41`, Sleep `#6c7eff`, Activity `#27b393`, Heart `#ec74f0`, Drinks `#1c91d8`, Social `#ff5a9c`, Learning `#dea416`, Gym `#82ba1e`), every pair staying 40 or more apart (ΔE, CIE76); tints are the accent mixed at 14 % into the sheet. The gym figures, the pixel scenes, the badges, the chest and the coin take a light outline on a dark fill. The pixel character is the exception: it keeps the light body and the dark outline of Default, inside a light rim of one cell, so that its dark outline and hair stay visible on the dark page. Every colour is a token, and nothing switches by itself.

## Language
The interface is in English.

## Decisions
Font families, icon family and design tokens are decided in ADR-0007. Themes, and the dark palette with them, are decided in ADR-0030.

## Today
The Today page follows direction A, "One sheet", of design exploration 01. `explorations/01-today/direction-a.png` is the target, with `direction-a-mobile.png` at 390 px and `direction-a-detail.png` for the details.

- **One sheet.** The evolution score, its three pillars, its history line, the six KPIs and a right column holding the alcohol-free timer, the next milestone and the records sit on one white sheet with a 14 px radius, divided by hairlines. The vertical hairlines between the KPIs stop short of the edges. The week section and the running chart sit directly on the page, without outer cards. The day list under them is a second sheet, described under "Day list".
- **Size scale.** Onest only, weights 400, 500 and 600. Score 132 px, timer 48 px, KPI figures 30 px, section titles 16 px, text 14 px, notes 13 px. Sheet padding 40 to 48 px on an 8 px spacing base; 8 px radius on controls.
- **No badges.** A change is plain text. Only its number takes a colour, green or red, and only when it means something.
- **Missing data is hatched.** "Learning, not tracked yet" and "Mood and energy, not logged" use the hatching of the calendar.
- **Figures.** Numbers in text use proportional figures. Tabular figures remain only where digits change in place: the alcohol-free timer, whose units each keep a fixed-width slot.
- **Motion.** Nothing moves while the page is idle except the timer. The other pages keep the delta badge and tabular figures until they are redesigned.

## Today, Source style
The Source style (ADR-0036) redraws the top sheet of Today after `references/0040-today-hero-source.png`; everything else on the page is Classic.

- **One sheet, two columns.** A main column and the right column of Classic's width, separated by one vertical hairline; the right column (timer, next milestone, records) has no other line, its blocks separated by space. The key figures sit on a band of `--color-surface-band` (halfway between the sheet and the page in Default Dark, `#1a1a1a`) with a hairline on its top edge and no line between the figures. Margins are 40 px on every side and the first figure starts under the score.
- **Score.** Same size as Classic, "/ 1000" beside it, then "+141 in 30 days · biggest gain Health +63"; the gain is left out when no pillar rose. The chart starts 16 px (`--space-4`) under that line, or under the fresh-start note when it shows.
- **Rings.** Health, Social, Learning to the right of the score, 80 px with an 8 px stroke, each in its area color with its share inside and "points / maximum" beside it. Hover or focus isolates the pillar in the chart (the other layers at `--opacity-layer-dimmed`) and opens its criteria, as the pillars of Classic.
- **History.** 224 px high, with room above the plot for the end total only. The weekly points of the three pillars stacked, Health at the bottom, each layer filled at `--opacity-layer-fill` with a solid line; at most three dotted gridlines on round values, month labels under the axis, a dot and the current total at the end. A vertical line and a tooltip (the week, its total, each pillar) follow the pointer; the keyboard reads it week by week.
- **Right column and figures.** The milestone track is 6 px in its area color. The records, most recent first, fill the space left under the milestone without making the column taller: Longest run, Best sleep, 30 nights, Lowest weight, Most steps in a day, Best running week, Gym sessions, best week, each on one line; the lowest weight is left out on the day it is set; a row that does not fit entirely is not shown, and in one column the two most recent are. The five key figures (no streak) are compact: 12 px above and below, the label, unit, change and note at 13 px, the value at 24 px (`--text-term`). Hover and focus light a rounded surface (`--radius-lg`) that hugs the figure, 4 px above and below it and 12 px beside it (8 px in two columns); it opens the area page. Markers are round dots.
- **Motion.** On the first display of the day the score counts up (`--motion-count-up`, `--ease-decelerate`) and the rings fill (`--motion-ring-fill`); nothing moves under reduced motion.
- **Narrower.** The hero lays itself out from its own width: below 1200 px one column (the right column under the main one, with a horizontal hairline), rings under the score, three figures a row; below 640 px 20 px margins and two figures a row.

## Today, Atlas style
The Atlas style (ADR-0039), the default style since Task 0056, arranges Today as a main column and a right rail. The main column holds the level, the key figures, the weekly targets and the day list; the rail holds Logged today, the records and On the road. Nothing sits on a sheet: the blocks are drawn on the page and separated by hairlines.

- **Frame.** From a frame of 1120 px, the rail is 376 px wide, behind a vertical hairline with 40 px on each side. Below, one column: the top block, the rail with a hairline above it, then the weekly targets and the day list.
- **Level.** "Evolution score" at 14 px in the secondary colour, then "Level 5" at 64 px (`--text-level`), and beside it the score at 24 px with "/ 1000" in the muted colour and the level a month ago under them. Top right, the change over 30 days as a delta badge, and under it a 168 by 48 px sparkline of the weekly totals, its area filled, a dot at the end.
- **Segments.** Ten segments of 12 px, 4 px apart, one per 100 points, filled in the progress colours up to the score, the current one in part. Under them, "80 points to level 6" with the figure in the primary colour, and at the right "Biggest gain this month: Health +20" with the pillar in its area colour.
- **Milestone.** "Next milestone:" and the threshold with its marker, what is left and the estimate at the right, then the 6 px track in its area colour.
- **Radar.** Left of the level, 352 px wide (264 px when the main column is under 1000 px; under the level block on a phone): four rings and three spokes in the gridline colour, the reading in the strong line colour over the band fill, a dot in the area colour at each reading, and at each vertex the pillar's name and share in its area colour with "points / maximum" under them.
- **Key figures.** Five figures between two hairlines, compact as in Source: Weight, Sleep score, Steps, Resting heart rate and "Alcohol-free for". Five columns from a main column of 1000 px, three then two below, two on a phone with the last figure across both. A figure never wraps.
- **Weekly targets.** "Weekly targets" at 16 px, the end of the week at 13 px in the muted colour beside it, "Edit goals" at the right; then a row of rings of 56 px with a 6 px stroke, each in its area colour with its share inside at 12 px, and beside it the name at 14 px in weight 500, the value at 16 px with "/ target unit" at 13 px in the secondary colour, and what is left at 13 px in the muted colour (the drinks against their maximum for the alcohol-free days, in the problem colour above it). All targets in one row from a main column of 1000 px, three a row at 703 px (two by two for four), two on a phone. A hairline closes the section.
- **On the road.** The last block of the rail, "On the road" at 16 px, in one column at every width. The map takes the full width of the rail, with an 8 px radius and a hairline. Beside the main column its bottom edge falls on the hairline under Weekly targets, whatever is above it, and it is never under 200 px; stacked, it is 280 px high. It is drawn from its own colours in each theme and stays sober in both: a ground close to the page, water and green barely apart from it, thin roads, only the highways 2 px, town names at 11 px in the muted colour. The track is the one strong colour: the violet of the palette, 4 px, on a thin casing of the page. Each place is a dot of 5 px in ink. "© OpenStreetMap" sits in the lower right corner. Under the map, in the type of the records: the distance and the time at 14 px in weight 500, the drives at the right at 13 px in the muted colour; the stops, the name at 14 px (muted without a name of its own) and the times at the right in weight 500; the week as seven bars of 56 px at most, the day shown in violet, a day without a drive a thin line; the month and the year with their kilometres at the right. Without a map file, the same track on the plain ground.
- **Day list.** The weekday at 16 px, the counts at 13 px in the muted colour, "All routines" at the right. No sheet and no group bar: "To do", "To watch" and "Closed" at 13 px in the muted colour, then the lines separated by soft hairlines. A line: the mark; the name at 14 px in weight 500 (240 px), regular once closed, muted and struck through when declined; the area as its colour square and its name (120 px); the value then the context at 14 px in the secondary colour, an overdue value in the problem colour; the actions at the right, a primary "Done", the "Postpone" link and the three dots of More, or "Undo" on a closed line. At 703 px the detail goes under the name; on a phone a line takes two rows, the area keeps its square only and More holds Postpone.
- **Rail.** "Logged today" at 16 px with "Edit" at the right, then one row per entry: the colour square and the name at 14 px in the secondary colour at the left, the value at 14 px in weight 500 and its detail at 13 px in the muted colour at the right; Mood and Energy as five short steps of 4 px and "n / 5". A row without data says "Not logged" in the muted colour with "Log". Then "Records" at 16 px: every record of Source, the most recent first, the name at the left, the value in weight 500 and the date in the muted colour in two right-aligned columns; when the rail is stacked, the two most recent.

## Drinks and Sleep, Studio style
The Studio style (ADR-0045, ADR-0046) puts Sleep, and Drinks when its sidebar layout is chosen, in a window that fills the space under the top bar, edge to edge: a toolbar with round buttons and a title with the date beside it and, on the first page of each area, the sentence of the day under them. The sidebar holds every sub-page, with tree lines and a value beside each name (`docs/reports/0070-studio-sidebar-drill-down/`).

- Two backgrounds on a wide screen, the sidebar and the page, one step lighter; the cards and the chart tracks share one more step. In the light theme, the page is white and they share one step darker. The phone keeps its own greys.
- The sidebar slides in 200 ms between the main menu and the sub-pages, to the left to go in, to the right to come back. The sub-pages have the width, the fonts and the selected item of the main menu. "›" marks the open area in the main menu.
- The top bar and the logo are one band, with one background and one hairline under it. The sidebar and its hairline start below, so the band stays still while the sidebar slides or scrolls. The sidebar never shows a scrollbar.
- The first page of each area fits one screen on a page of 1920 × 960 px: its charts and rows grow to the height of the window, and its two columns end together.

- Coral has three roles. Solid, with dark text: the chosen day, and nothing else. Muted: the current page on the phone and the pills of a sentence. Bright: rings, the highlighted column and small text.
- Green means alcohol-free or a good score. The other columns and the light and awake stages are greys.
- Columns stand on tracks; nights are bars on a clock scale; thirty days are thin columns. One column is in coral.
- A sentence with colored pills sums up the chosen day, with its own wording for every situation. It starts at the left edge of the title, without a background, at 18 px (16 px on the phone), between the title and the text.
- No note stands under a chart.

### Drinks in tabs
The default layout of Drinks in Studio (ADR-0048), from direction B (`docs/reports/0073-studio-drinks-tabs/`).

- Three tones: the page, which is the background of the sidebar (`#111111`, `#f7f7f7`), the closed tabs (`#151515`, `#eeeeee`) and the panel (`#191919`, `#ffffff`). The open tab has the color of the panel, with 20 px corners, and flows into it.
- Blue is alcohol-free days, the current stretch, water, coffee and soda. Coral is drinks and energy. Green is only in the chips that bring good news. Zero is a grey square, a day that is not logged an outlined one.
- The counter is at 72 px (64 px on the phone), the key figures at 34 px, the values of the tabs at 26 px (15 px on the phone).
- Everything is counted in squares or dots: a day, a drink, 25 cl, a cup, 0.1 kg. A line under the title of the chart says what one square is.
- Each square of the alcohol matrix holds its number of drinks, so it holds 34 weeks at most.
- Alcohol fits a page of 1920 × 960 px, in both languages.

## Day list
The "Day" section of Today, after "This week", is the grouped list of direction 7 of design exploration 06 (`explorations/06-today-redesign/direction-7-light.png`). Only its structure is taken: it is drawn with the tokens of the active theme, as the rest of Today. It replaces the row of day tiles of exploration 03 and the "Today's plans" section. `docs/reports/0039-today-list/` shows it in both themes at 1920 and 390 px.

- **Head.** The "Day" heading at 16 px with the calendar line of the day beside it, in the muted colour.
- **Sheet.** One sheet as the top sheet: hairline, 14 px radius, the raised surface. Up to three groups, "To do today", "To watch" and "Done"; a group with no line is not drawn, and a day with nothing at all has one muted line.
- **Group bar.** An icon, the name at 14 px in weight 600 and the count, on a tint of the theme: the warning surface for what is to do, the hover surface for what is watched, the ok surface for what is done.
- **Line.** Six columns that align across the groups: the state mark, the name at 14 px in weight 500 (200 px), the area chip (104 px), the value with its chip, the context in the muted colour, the actions at the right. A line is 48 px high at least and separated by a soft hairline.
- **Marks.** The marks of the plans (ring, check, cross, arrow, flag), a clock for a watched goal and a calendar for the next plan.
- **Chips.** The area chip is a pill on the tint of its area with its colour square and its name in the edge colour; a home plan takes the home colour and mood and energy the neutral one, named "Day". A status chip says "Overdue" (problem), "Ends today" (warning), "Ends tomorrow" (neutral), "Goal reached", a percentage or "Longest run" (ok).
- **Value.** An overdue or missed value is in the problem colour. The next plan is a lighter line and does not count. A watched line has a thin progress track after its value, 4 px high and 112 px wide (56 px when the line is folded), in the colours of the other progress bars. On the day a watched line says "Ends today" or "Ends tomorrow", its context gives the progress without the date.
- **Actions.** A plan keeps its own actions, a bordered "Done" first, then links. "Log" is a bordered button; a pen edits a logged section; an arrow opens an area page. The primary button of the page stays "Log day". On a phone a plan line with more than two actions shows one of them, "Done" on an open plan and "Undo" on a settled one, and a "More" button with three dots that opens a menu with the others (Another day, Decline, Postpone, Start); the menu has rows of 40 px and opens under its button.
- **Widths.** Six columns when the sheet is 960 px wide or more, which on Today is a window of about 1240 px. Below, a line folds to two rows: the mark, the name, the area and the value at the end of the first; the context, cut with an ellipsis, and the actions at the end of the second. Every line keeps these two rows at 390 px; only while a day is being chosen in a line does its date field take a row of its own. On a phone the area keeps only its colour square and the actions are 40 px high.

## Insights
The page under "Statistics" follows Atlas in every style: no sheet, blocks drawn on the page and separated by hairlines (`docs/reports/0062-statistics-insights/`, `docs/reports/0063-insights-all-series/`, `docs/reports/0064-my-charts/`, `docs/reports/0065-insights-reading-tabs/`).

- **Tabs.** The tabs of Settings under the title, then the dates of the period and its number of days at 13 px in the muted colour. The period chooser ends with "Since" and the start date.

- **Sentences.** "Today" and "This week" at 13 px in the muted colour, side by side, each over one or two short sentences at 16 px. When nothing reliable can be said, the sentence says so in the muted colour.
- **Columns.** From 1120 px, the chart and the weekday averages at the left, "Strongest links" in a rail of 376 px behind a vertical hairline. Below, one column with the links last.
- **Chart.** 320 px high, three hairlines and no value axis. Each line is 2 px in the colour of its area; a second and a third series of one area are dashed and dotted; mood and energy take the neutral colour. The legend above is also the picker: the line, the name in a pill menu, the lowest and highest values in the muted colour, "7-day average" when the lines are averages. A vertical dashed line and a tooltip give the day, its real values and the averages.
- **Links.** Two area squares, the link in words at 14 px, then its strength in weight 500 with the delay and the number of days in the muted colour. The link shown in the chart sits on the hover surface with an 8 px radius.
- **Weekday averages.** One block per series, two a row (one on a phone): seven neutral bars from zero, the average above and the weekday with its number of days under. A series without a weekday habit looks flat, on purpose. Under three days, a dash.
- **All series, chart.** 480 px high (320 px on a phone), three hairlines and no value axis. Solid, dashed, dotted, dash-dotted, short-dashed, then dot-dot-dash inside one area, always the same for a series. Lines are 2 px, 1.5 px above eight series. A missing day breaks the line and a day alone is a dot. The line pointed at in the legend comes forward at 2 px and the others fall to 20 % opacity.
- **All series, legend.** One column per area in the order of the sidebar, then "Mood and energy": the area square and its name at 12 px, then one button of 24 px per series with its line. A series switched on is in ink at weight 500, one switched off is muted with its line at 20 %. The presets are chips on the title line. On a phone the legend goes under the chart, in two columns.
- **All series, reading a day.** A vertical dashed line on every chart, a dot on each line, and a raised panel beside the line, on the side with more room, with the value of the day and the average; on a phone the panel opens just under the chart.
- **All series, rows.** One per series, full width, 96 px, with the same left and right edges as the large chart: the name at the left, the range at the right, replaced by the day and its value while pointing. Two hairlines carry the highest and the lowest value, or zero for an amount. Dates under the last row of each area.
- **My charts, layout.** Two charts a row from 1120 px, one below; a chart alone on its row takes the full width. Hairlines between the rows and between the two columns, no box. The title at 16 px over its dates in the muted colour, four icon buttons at the right (under the title on a phone), the legend with its ranges, then a plot of 320 px, aligned with its neighbour, and a note of two lines at most. "New chart" takes the place of the period chooser.
- **My charts, marks.** Lines as elsewhere; an area is the line over its colour at 22 % opacity. Bars take the colour of their area in four strengths, from the full accent to the lightest, in the order of the series; two parts of a stack are 1 px apart. A value axis at the left, except for lines of different units. Never an axis above the highest possible value (5 for mood and energy, 100 for a score).
- **My charts, reading a day.** The panel of All series. A stack ends with its total over a hairline, "Missing" when a part is missing.
- **My charts, editor.** The dialog of 560 px: title, type with one line on what it accepts, series by area in two columns (one on a phone), period. The reason a series does not fit is under its name at 12 px, in the error colour when the series is ticked.
- **Tabs on a phone.** One line that scrolls sideways; the current tab is brought to the middle.
- **Drivers, Best days, Aftermath, Progress, head.** The question at 16 px with its picker beside it, a sentence at 16 px, then the table. Short notes in the muted colour at the end. No period chooser.
- **Comparison table.** Rows of 64 px between hairlines: the area square and the name, the difference at weight 500 over its interval, then the two averages over their number of days. "Uncertain" and missing days are muted. On a phone, the name and the difference share the first line and the averages the second.
- **Drivers, bars.** On each side of one zero line, 12 px high, in the colour of the area, all on one scale; a thin line shows the interval. The bar of an uncertain line falls to 20 % opacity.
- **Progress, marks.** The word "Better" or "Worse" after the change, in the positive or negative text colour; "Changed" in the muted colour when no direction is better. A title per area.
- **Aftermath, grid.** One row per outcome, four cells (two by two on a phone). The cell of a clear difference takes the colour of the area, at most at 22 % opacity, and fades with the size of the difference; an uncertain cell has no colour. The pill menu of the outcome is its row title, with the baseline under it.

## Gym
Gym is the eighth area (ADR-0025). Its accent is the moss green `#6e9d0e`, its card edge `#4d6f06` and its tint `#f6fbe9`. Every area accent, and the positive green, stays at a distance ΔE (CIE76) of at least 45 from the Gym accent, which reads at 3 : 1 or more on white.

The exercise figures follow style B, "Print", of design exploration 02 (`explorations/02-gym-figures/style-b.png`): one character in black outline on white, grey tones and hatching, and the Gym accent on the headband only. They show an exercise, so they are not decoration.

- **Sizes.** 240 px in the guided mode and 64 px in lists and panels. Under 100 px the drawing is simplified: a thicker outline, no far limbs and a flat tone in place of the hatching.
- **Motion.** A 240 px figure loops one repetition. A 64 px figure stays still and moves on hover and on keyboard focus; in the style guide every figure moves. With reduced motion a figure rests on its hardest position.
- **Corrections.** In the push-ups the elbows stay below the line of the trunk and point toward the feet. In the curl the dumbbell is never hidden behind the leg.
- **Neutral figure.** A custom exercise shows the character standing still.

## Routines
The Routines page follows the sheet of Today (ADR-0035, ADR-0038): a header with the summary and "New routine", two tabs, "Routines" and "Statistics", then one white sheet where the routines are grouped by category under a tinted heading.

- **Row.** The name with its rule in a sentence, what comes next (or the progress of the period of a frequency on a track), the streak with the marks of the last occurrences, the actions, then the pen that opens the panel. On a phone the same parts stack in one column.
- **State marks.** Planned is an empty ring, done a check, declined a cross, postponed an arrow, missed a flag. A state is never told by colour alone. A missed occurrence is written in the problem colour.
- **Home colour.** Home tasks take the neutral set under its own token group, `color.home`, so that a theme can give them a colour; gym, running, reading and series take the colour of their area, and the category Other the neutral colour.
- **Panel.** Creation and editing happen in the side panel, as one form that reads as a sentence, shown at its top: "Yoga, every Tuesday and Friday at 19:00" or "Stretching, 3 times a week". Under it: the name, the choice "On fixed days" or "A number of times", the seven day buttons with "Every day", "Every week" to "Every 12 weeks", the time and the last day, or the count with its period (a week, every 2 to 4 weeks, a month); then the next five dates, or the next periods of a frequency, before anything is saved; then the category, and the presets of the home tasks.
- **Today.** The occurrences of the day are lines of the day list, with their mark, their time and their actions; the next occurrence is its last line under "To do today", with "All routines". A frequency is watched there until its period is complete: "2 times to go", its track, and "Done".
- **Statistics.** Five figures (success, declined, missed, best streak, best weekday), occurrences per week stacked by outcome, what was kept by weekday, one chart per frequency against its target, and a table with one row per routine.

## Calendar
The calendar (ADR-0038) is two lists, a month and a week, dense but calm: no hour grid, no all-day zone, no card. `docs/reports/0046-calendar-routines/` shows it in both themes at 1920 and 390 px.

- **Toolbar.** The view menu (Month, Week), the period with its arrows and "Today", the "Routines" switch, with a "Routines hidden" chip while it is off, then "New routine" and the primary "New event".
- **Day.** A day lists its entries one per line, in a fixed order: the routines with the mark of their state, the events and holidays, the outings, the workouts and runs. Each line starts with the colour square of its area or calendar; an entry with a time shows it first, and those without a time follow. A done routine is written in the secondary colour, a declined one struck through, a missed one in the problem colour. Nothing is folded: every routine is written by its name.
- **Month.** Seven columns and one row per week; the day number at the top right of its cell, a filled ink disc for today, the weight of the day at the top left in the tick size. Lines are 20 px high; when a day holds more than fit, the last line is "+N". The days of the other months are hatched and a holiday is tinted. At the left of each week, a rail of 176 px, "On any day", lists the routines that have no fixed day with their progress, "2/3" or "25 %", in the ok colour once complete and in the problem colour once missed.
- **Week.** Seven columns as tall as the page, each headed by its weekday and number (today in an ink pill) with the weight at the right, then the lines at 28 px in the body size. The routines done on any day sit in a strip of pills above the columns.
- **Day panel.** A click anywhere on a day opens it in the side panel, titled with the date: "New event" and "New routine", then the sections Routines (with Done, Decline, Postpone, Undo), Events (a title opens the event), Outings, Workouts and runs, "On any day" (each period with its track and "Done", which lands on that day) and Weight.
- **Phone.** The month becomes compact: a number per day and up to four marks, one per entry, a routine as a ring in the colour of its area, hollow while planned and filled once done, then "+N"; the chosen day, today at first, is listed under the grid with the content of the day panel. The week stacks its seven days under the strip.


## Files explorer
The Files page looks and works like the default Windows file explorer, drawn with the LifeOS tokens: no chart, no dashboard element, nothing beyond an explorer except the search of the whole drive. `docs/reports/0031-files-explorer/explorer-1920.png` shows it, with `explorer-dark-1920.png` in Default Dark and `explorer-390.png` on a phone.

- **One sheet.** The explorer is one white sheet that fills the whole content area, like a native file explorer: from just under the top bar to the bottom of the window, and from the sidebar to the right edge, with no outer margin, border or rounded corner. Hairlines divide it inside. From top to bottom: the address bar, the toolbar, the panes, the status bar on the last line of the window. Each pane scrolls on its own; the page itself does not scroll. `docs/reports/0037-layout-fixes/files-after-1920.png` shows it since Task 0037.
- **Address bar.** Back, Forward and Up as bordered icon buttons; the path as a breadcrumb inside a field, each folder above the current one a link; a click on the empty part of the field turns it into an editable path, and a refused path is explained just under it. The search field sits at the right, with a "Whole drive / This folder" switch beside it while a search is shown.
- **Toolbar.** Borderless buttons on one line: "New folder" and "Upload" with their text, Cut, Copy, Paste, Rename and Delete as icons with a tooltip, hairline separators, "Sort" and "View" as menus, "Preview pane" and "Show hidden" as buttons that stay pressed, and "Lock now" at the right. What does not apply is at 45 % opacity. Delete is the only red.
- **Navigation pane.** On the top bar grey, at the left: "Quick access" with one row per pinned folder, "Drive" with the folder tree, and "Trash" pinned at the bottom above a hairline. Rows are 32 px high, the current one on the hover grey in weight 500; a tree level indents by 16 px and expands by a small chevron.
- **Details.** A table without outer border: a sticky header on the top bar grey with Name, Date modified, Type and Size (and Folder for search results), each column resized by a hairline handle at its right; rows of 40 px separated by soft hairlines. A check box at the left of each row appears on hover, on keyboard focus and once anything is ticked; it is always shown on a touch device. A ticked row takes the hover grey, the file shown in the preview pane also takes a 3 px ink edge at the left, a cut row is at 45 % opacity.
- **Large icons.** Tiles of 176 px at least with a 128 px picture: the thumbnail of a picture, otherwise the icon of the kind. The check box sits in the top left corner of the tile.
- **Preview pane.** At the right, resizable: the name, the kind, size and date, "Open" and "Download", then the preview on the canvas colour.
- **Status bar.** One 32 px line on the top bar grey, in the caption size and the muted colour: the number of items, the selection with its size, the clipboard ("2 items to move"), and the free space of the drive at the right.
- **Menus.** A context menu is a raised sheet with the overlay shadow, 224 px wide at least, rows of 32 px with an icon, a label and the shortcut in the muted colour.
- **Phone.** No pane, no toolbar, no status bar: Up and the breadcrumb, the search with a "more" button, the pinned folders as a row of chips that scrolls sideways, then the list from one edge of the screen to the other, without side border or rounded corner, with a check box and a "…" button per row in the page gutter. A bar with the count and "Actions" stays at the bottom while something is ticked; the actions open in a bottom sheet.

## Target layouts
- `explorations/01-today/direction-a.png`: the Today page, as described above. It replaces `target/today-layout.png` for the layout of Today.
- `explorations/06-today-redesign/direction-7-light.png`: the grouped list of the "Day" section of Today, for its structure only, as described under "Day list". It replaces `explorations/03-today-simplified/direction-b-detail.png`, the day row as tiles.
- `target/today-layout.png`: the earlier Today target approved by the project lead, which set the visual language of LifeOS: colour squares as area markers, one typeface and no monospace.
- `target/entry-panel.png`: the daily entry panel approved by the project lead, built from cards with a colour square, a title and a one-line summary, with drink tiles, an alcohol line, large mood and energy buttons and a footer with a single "Done" button.
