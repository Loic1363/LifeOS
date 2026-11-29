# Visual reference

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

- **One sheet.** The evolution score, its three pillars, its history line, the six KPIs and a right column holding the alcohol-free timer, the next milestone and the records sit on one white sheet with a 14 px radius, divided by hairlines. The vertical hairlines between the KPIs stop short of the edges. The week section, the running chart and the day row sit directly on the page, without outer cards. The day row is described under "Day row".
- **Size scale.** Onest only, weights 400, 500 and 600. Score 132 px, timer 48 px, KPI figures 30 px, section titles 16 px, text 14 px, notes 13 px. Sheet padding 40 to 48 px on an 8 px spacing base; 8 px radius on controls.
- **No badges.** A change is plain text. Only its number takes a colour, green or red, and only when it means something.
- **Missing data is hatched.** "Learning, not tracked yet" and "Mood and energy, not logged" use the hatching of the calendar.
- **Figures.** Numbers in text use proportional figures. Tabular figures remain only where digits change in place: the alcohol-free timer, whose units each keep a fixed-width slot.
- **Motion.** Nothing moves while the page is idle except the timer. The other pages keep the delta badge and tabular figures until they are redesigned.

## Day row
The "Day" section of Today follows direction B, "Tiles", of design exploration 03, for that section only. `explorations/03-today-simplified/direction-b-detail.png` is the target, with `direction-b.png` for the row in the page and `direction-b-mobile.png` at 390 px. Everything above "Day" stays as direction A of exploration 01 describes it.

- **Tile.** A 2 px line in the area accent across the top, the area tint mixed at 62 % with white, no left edge and no colour square. Square top corners, 8 px radius at the bottom. 12 px of padding above and below, 14 px at the sides (12 px on a phone), 94 px high at least, 8 px between tiles.
- **Text.** A title at 13 px in the muted colour, a value at 14 px in weight 500, and at most one detail line at 12 px in the muted colour. Text is never cut: it wraps. The Social tile is the exception: its outing text keeps to two lines, the description and the times with the people, each cut with an ellipsis and whole in the tooltip, so that the row keeps its height.
- **Content.** Weight; Sleep with the bed and wake times; Run with its start and end, or Activity with the steps; Heart with the lowest and highest rate; Drinks with the alcohol, then water, coffee and soda; Social with the outing, its times and its people; Learning with the episodes, then the pages; Gym with the routine, then the start, the sets and the duration; Mood and energy, which is neutral.
- **Empty.** A tile with nothing logged keeps its title, takes the hatching, loses its coloured line and says "Not logged" or "No Garmin data". "No outing", "No workout" and "No alcohol" are answers: they stay plain.
- **Widths.** One row of nine from 1800 px, where each tile takes the width of its text and an equal share of what is left. A regular grid of three columns and three rows from 768 to 1799 px. Two columns below 768 px, with Social across both after Drinks and Learning, so that no tile is alone on a row.
- **Opening.** The whole tile is the control, with the focus ring around it. A manual tile opens its section of the entry panel; Sleep, Run or Activity and Heart open their area page.

## Gym
Gym is the eighth area (ADR-0025). Its accent is the moss green `#6e9d0e`, its card edge `#4d6f06` and its tint `#f6fbe9`. Every area accent, and the positive green, stays at a distance ΔE (CIE76) of at least 45 from the Gym accent, which reads at 3 : 1 or more on white.

The exercise figures follow style B, "Print", of design exploration 02 (`explorations/02-gym-figures/style-b.png`): one character in black outline on white, grey tones and hatching, and the Gym accent on the headband only. They show an exercise, so they are not decoration.

- **Sizes.** 240 px in the guided mode and 64 px in lists and panels. Under 100 px the drawing is simplified: a thicker outline, no far limbs and a flat tone in place of the hatching.
- **Motion.** A 240 px figure loops one repetition. A 64 px figure stays still and moves on hover and on keyboard focus; in the style guide every figure moves. With reduced motion a figure rests on its hardest position.
- **Corrections.** In the push-ups the elbows stay below the line of the trunk and point toward the feet. In the curl the dumbbell is never hidden behind the leg.
- **Neutral figure.** A custom exercise shows the character standing still.

## Plans
The Plans page follows the sheet of Today (ADR-0035): a header with the summary and "New plan", two tabs, "Plans" and "Statistics", then one white sheet where the plans are grouped by category under a tinted heading.

- **Row.** The name with its rule in a sentence, what comes next (or the progress of a period goal on a track), the streak with the marks of the last occurrences, the actions, then the pen that opens the panel. On a phone the same parts stack in one column.
- **State marks.** Planned is an empty ring, done a check, declined a cross, postponed an arrow, missed a flag. A state is never told by colour alone. An overdue occurrence is written in the problem colour.
- **Home colour.** Home tasks take the neutral set under its own token group, `color.home`, so that a theme can give them a colour; gym, running, reading and series take the colour of their area.
- **Panel.** Creation and editing happen in the side panel: presets for the home tasks, the category, the name, the rhythm, and the rule read back in one sentence with the next date.
- **Today.** "Today's plans" is a section of its own between the sheet and "This week": one tile per occurrence of the day and per overdue one, with its mark, its time or its progress, and its actions. With plans but nothing planned it is one line naming the next occurrence; with no plan it is absent.
- **Calendar.** A plan is an item in the colour of its category with its mark; a declined one is struck through and a missed one has a red edge. A period goal is one all-day item on the last day of its period, with its percentage. In the week views the all-day plans of a day have a line of their own under the other all-day items: one plan under its name, several as "Plans · 3" with one mark per plan, which opens the day.
- **Statistics.** Five figures (success, declined, missed, best streak, best weekday), occurrences per week stacked by outcome, what was kept by weekday, one chart per period goal against its target, and a table with one row per plan.

## Files explorer
The Files page looks and works like the default Windows file explorer, drawn with the LifeOS tokens: no chart, no dashboard element, nothing beyond an explorer except the search of the whole drive. `docs/reports/0031-files-explorer/explorer-1920.png` shows it, with `explorer-dark-1920.png` in Default Dark and `explorer-390.png` on a phone.

- **One sheet.** The explorer is one white sheet with a 14 px radius that fills the page under the top bar, divided by hairlines. From top to bottom: the address bar, the toolbar, the panes, the status bar. Each pane scrolls on its own; the page itself does not scroll.
- **Address bar.** Back, Forward and Up as bordered icon buttons; the path as a breadcrumb inside a field, each folder above the current one a link; a click on the empty part of the field turns it into an editable path, and a refused path is explained just under it. The search field sits at the right, with a "Whole drive / This folder" switch beside it while a search is shown.
- **Toolbar.** Borderless buttons on one line: "New folder" and "Upload" with their text, Cut, Copy, Paste, Rename and Delete as icons with a tooltip, hairline separators, "Sort" and "View" as menus, "Preview pane" and "Show hidden" as buttons that stay pressed, and "Lock now" at the right. What does not apply is at 45 % opacity. Delete is the only red.
- **Navigation pane.** On the top bar grey, at the left: "Quick access" with one row per pinned folder, "Drive" with the folder tree, and "Trash" pinned at the bottom above a hairline. Rows are 32 px high, the current one on the hover grey in weight 500; a tree level indents by 16 px and expands by a small chevron.
- **Details.** A table without outer border: a sticky header on the top bar grey with Name, Date modified, Type and Size (and Folder for search results), each column resized by a hairline handle at its right; rows of 40 px separated by soft hairlines. A check box at the left of each row appears on hover, on keyboard focus and once anything is ticked; it is always shown on a touch device. A ticked row takes the hover grey, the file shown in the preview pane also takes a 3 px ink edge at the left, a cut row is at 45 % opacity.
- **Large icons.** Tiles of 176 px at least with a 128 px picture: the thumbnail of a picture, otherwise the icon of the kind. The check box sits in the top left corner of the tile.
- **Preview pane.** At the right, resizable: the name, the kind, size and date, "Open" and "Download", then the preview on the canvas colour.
- **Status bar.** One 32 px line on the top bar grey, in the caption size and the muted colour: the number of items, the selection with its size, the clipboard ("2 items to move"), and the free space of the drive at the right.
- **Menus.** A context menu is a raised sheet with the overlay shadow, 224 px wide at least, rows of 32 px with an icon, a label and the shortcut in the muted colour.
- **Phone.** No pane, no toolbar, no status bar: Up and the breadcrumb, the search with a "more" button, the pinned folders as a row of chips that scrolls sideways, then the list with a check box and a "…" button per row. A bar with the count and "Actions" stays at the bottom while something is ticked; the actions open in a bottom sheet.

## Target layouts
- `explorations/01-today/direction-a.png`: the Today page, as described above. It replaces `target/today-layout.png` for the layout of Today.
- `explorations/03-today-simplified/direction-b-detail.png`: the day row of Today as tiles, as described under "Day row".
- `target/today-layout.png`: the earlier Today target approved by the project lead, which set the visual language of LifeOS: colour squares as area markers, one typeface and no monospace.
- `target/entry-panel.png`: the daily entry panel approved by the project lead, built from cards with a colour square, a title and a one-line summary, with drink tiles, an alcohol line, large mood and energy buttons and a footer with a single "Done" button.
