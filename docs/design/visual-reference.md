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

## Themes
Light theme first. A dark theme is planned: every color must be a token so that it can be redefined.

## Language
The interface is in English.

## Decisions
Font families, icon family and design tokens are decided in ADR-0007. The dark palette remains open.

## Today
The Today page follows direction A, "One sheet", of design exploration 01. `explorations/01-today/direction-a.png` is the target, with `direction-a-mobile.png` at 390 px and `direction-a-detail.png` for the details.

- **One sheet.** The evolution score, its three pillars, its history line, the six KPIs and a right column holding the alcohol-free timer, the next milestone and the records sit on one white sheet with a 14 px radius, divided by hairlines. The vertical hairlines between the KPIs stop short of the edges. The week section, the running chart and the day cards sit directly on the page, without outer cards; the day cards keep their tint and their accent edge.
- **Size scale.** Onest only, weights 400, 500 and 600. Score 132 px, timer 48 px, KPI figures 30 px, section titles 16 px, text 14 px, notes 13 px. Sheet padding 40 to 48 px on an 8 px spacing base; 8 px radius on controls and day cards.
- **No badges.** A change is plain text. Only its number takes a colour, green or red, and only when it means something.
- **Missing data is hatched.** "Learning, not tracked yet" and "Mood and energy, not logged" use the hatching of the calendar.
- **Figures.** Numbers in text use proportional figures. Tabular figures remain only where digits change in place: the alcohol-free timer, whose units each keep a fixed-width slot.
- **Motion.** Nothing moves while the page is idle except the timer. The other pages keep the delta badge and tabular figures until they are redesigned.

## Gym
Gym is the eighth area (ADR-0025). Its accent is the moss green `#6e9d0e`, its card edge `#4d6f06` and its tint `#f6fbe9`. Every area accent, and the positive green, stays at a distance ΔE (CIE76) of at least 45 from the Gym accent, which reads at 3 : 1 or more on white.

The exercise figures follow style B, "Print", of design exploration 02 (`explorations/02-gym-figures/style-b.png`): one character in black outline on white, grey tones and hatching, and the Gym accent on the headband only. They show an exercise, so they are not decoration.

- **Sizes.** 240 px in the guided mode and 64 px in lists and panels. Under 100 px the drawing is simplified: a thicker outline, no far limbs and a flat tone in place of the hatching.
- **Motion.** A 240 px figure loops one repetition. A 64 px figure stays still and moves on hover and on keyboard focus; in the style guide every figure moves. With reduced motion a figure rests on its hardest position.
- **Corrections.** In the push-ups the elbows stay below the line of the trunk and point toward the feet. In the curl the dumbbell is never hidden behind the leg.
- **Neutral figure.** A custom exercise shows the character standing still.

## Target layouts
- `explorations/01-today/direction-a.png`: the Today page, as described above. It replaces `target/today-layout.png` for the layout of Today.
- `target/today-layout.png`: the earlier Today target approved by the project lead, which set the visual language of LifeOS: colour squares as area markers, one typeface and no monospace.
- `target/entry-panel.png`: the daily entry panel approved by the project lead, built from cards with a colour square, a title and a one-line summary, with drink tiles, an alcohol line, large mood and energy buttons and a footer with a single "Done" button.
