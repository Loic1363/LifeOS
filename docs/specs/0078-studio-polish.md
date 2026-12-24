Task 0078 — Studio polish series

Mode: direct implementation. This task is a series of small parts sent one after another in this session. Each part is appended to this spec file verbatim, and to the report, as "Part N". After each part, stop and print the report of that part only. The project lead checks each part himself with the local preview (local.cmd) on his machine, then sends the next part.

Standing rules
1. Never run any git command or the gh command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
2. No comments in code or hand-written config files. Logging and prints are allowed. Code explains itself through naming and structure.
3. Never mention the tools used to produce the code, anywhere in the repository. Never create instruction files addressed to development tools.
4. Implement only what this spec asks. Put extras under "Proposals for later specs".
5. No new dependency unless this spec allows it. Never install system-wide software.
6. If the spec is ambiguous, take the most conservative option and report it. Stop and ask when architecture is affected.
7. Never create or edit ADRs on your own. Significant uncovered choices go under "Deviations".
8. Professional layered architecture as described in docs/architecture.md. A layer only depends on layers below it. Typed code, small modules, intention-revealing names, tests for every public behavior.
9. All visual styling lives in the style layer (design tokens). Components never hardcode colors, fonts or sizes.
10. Build, test and run before reporting. Report real results. UI tasks include desktop and mobile screenshots.
11. docs/specs/ holds every task exactly as received: complete, verbatim, never summarized or shortened. docs/reports/ holds your reports. docs/decisions/ holds ADRs, created only when a spec dictates them and recorded verbatim.
12. For any task with several phases, maintain docs/reports/NNNN-progress.md (NNNN is the task number). Update it as the last action of each phase, before starting the next one: completed phases, current test counts, files touched, and the exact next step, precise enough to resume from it and the spec alone after a context reset. Fold it into the final report and delete it at the end.
13. Verification budget: while working, run only the tests of the modules you touch; run the full suites once at the end. Screenshots at 1920 and 390 px in the default theme, plus one in dark, unless the spec asks for more. No other browser and no parallel agents unless the spec asks for them.
14. Any API or web instance you start for checks runs with every outbound setting cleared, exactly as the local preview does (Garmin key empty and sync off, YouTube, DeepL, MyMemory, Open Library contact, releases and updater settings empty, Dawarich settings empty, FILES_ROOT empty), and on a database you checked by its printed target. The test database address comes from the test launcher, never from .env. Never let a check reach an outside service with the project lead's keys.

Series rules
- Verification per part: build, lint, format:check, and the tests of the modules you touch; the screenshots the part asks for. The full suites (test and test:integration) run at the end of the series only, when the project lead says "final check".
- Keep docs/reports/0078-progress.md up to date after each part (parts done, files touched).
- Never stop or change the project lead's local preview; use your own ports for checks.

Context
- Report 0077 accepted; 0.18.0 released (Sleep in tabs, sleep goals).
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part 1 — "Show 30 nights" on Sleep: stretching lines and an animated list
Read: the Last night tab of Studio Sleep, its "Night by night" chart and its "Show 30 nights" / "Show 7 nights" toggle, the hover tokens of Task 0075.
1. Icon: three horizontal lines of different lengths (list icon). On hover and on keyboard focus, the lines stretch one after another from their left end: the first to 125 %, the second shrinks to 70 %, the third to 110 %, 40 ms apart; a fourth, shorter line fades in under them 120 ms after the hover starts. Leaving reverses it. 300 ms each, easing cubic-bezier(.2,.8,.2,1).
2. Button: on hover, the hover surface of the tabs (280 ms, same easing). The label changes between "Show 30 nights" and "Show 7 nights" with a crossfade: the old label leaves 6 px upward while the new one arrives from 6 px below, 220 ms. The button never changes width abruptly.
3. Opening: the list grows from 7 to 30 rows; each new row grows from 0 to its height and fades in (320 ms, same easing). Closing: the same in reverse. The seven first rows, the time scale and the bars never move; nothing overlaps the next row of the panel.
4. When closing, if the button would leave the viewport, the page scrolls smoothly just enough to keep it visible.
5. prefers-reduced-motion: no movement; the list and the label change at once.
6. All durations, distances, scales and easings are Studio tokens.
Checks: tests for the toggle state, the label and the reduced-motion rule; screenshots at 1920 × 960 dark: closed, button hovered, list open.

Part 1 — Correction 1
1. Hover in dark: the button lightens instead of darkening. Resting surface unchanged; hover surface one clear step lighter (about #2c2c2c) and its border one step lighter too, as tokens. Light theme unchanged.
2. Your question: the movement is fine when the chosen night is more than 7 nights back. Keep the list as it is.
Checks: the button hovered at 1920 × 960, dark and light.

Part 2 — Local preview data always reach today
In the project lead's local preview, the fictional data stop a few days before today: the latest nights, drinks and days are empty, so Studio pages show dashes and half-empty charts.
1. Find how the local preview (local.cmd and its scripts) creates its demo data and when, and explain it in the report.
2. Make the preview's demo data always cover the days up to today when the preview starts: either regenerate them on each start, or shift them so the last generated day is today. Choose the simplest safe way and say why.
3. Only the preview database (lifeos_preview) is touched, never lifeos. The preview keeps every outbound setting cleared.
4. Document the behaviour in docs/development.md, "Local preview".
Checks: tests for the date shift or regeneration; one screenshot of Sleep, Last night, at 1920 × 960 dark from a preview started today, with every tab filled.

Part 3 — Last night: stage figures as dumbbells with a period selector
The project lead replaces the chips under the four stage figures of the Last night tab (share of the night, "Avg … · 7 n") with a comparison he chose from a prototype. Build it as a reusable Studio component (for example ui/studio/ComparisonDumbbells), because other pages will use the same pattern later.

1. Meaning: each stage shows its share of the night's sleep (the existing definition of the share, unchanged; state it in the report) and compares it with a period chosen by the viewer.
2. Period selector, at the right of the column title "Last night": a segmented control "Prev · 7 n · 30 n" (previous night, 7-night average, 30-night average; French « Veille · 7 n · 30 n »). Default 7 n. A pill slides behind the selected button (320 ms, cubic-bezier(.2,.8,.2,1)); buttons lighten on hover and press in slightly on click (scale .94). Keyboard: arrows move, Enter or Space selects; proper radio-group semantics.
3. Each stage row: the coloured stage label on the left; on the right the share in large figures ("17 %"), the duration in grey ("1 h 22"), and the difference in points with the chosen period ("+2", "−1", "=").
4. Under it, the dumbbell on one shared scale for the four stages (0 to the highest value rounded up to the next 10 %, at least 70 %): a thin axis, a hollow dot for the chosen period, a filled dot in the stage colour for this night, and a line in the stage colour between them.
5. Colour of judgement: Deep and REM, more is better; Awake, less is better; Light has no judgement. The hollow dot's ring and the difference are green when better, coral when worse, grey for Light and for equal.
6. Changing the period: the hollow dot, the line and the difference move to their new values (450 ms, same easing); the difference fades out and back in with its new value. No re-render flash.
7. Hovering or focusing a stage row: the row background lightens slightly, both dots grow 1.25×, and the share, duration and difference give way (crossfade, 5 px) to the comparison text "7 n 16 % (1 h 18) → last 17 % (1 h 22)". This keeps the average durations that the chips showed.
8. On first display, each line draws from the hollow dot to the filled dot (500 ms, 150 ms delay).
9. prefers-reduced-motion: no movement, values change at once. Touch: no hover; a tap on a row shows the comparison text until the next tap.
10. The column keeps its current height or less; nothing overlaps the bottom row; no chip remains under the four figures.
11. Both languages. All sizes, durations, easings and colours are Studio tokens. The list-of-facts test is updated: the 7-night averages are read from the comparison text; add the previous-night and 30-night comparisons.
Checks: tests for the selector, the differences and their colours per stage, the reduced-motion rule; screenshots at 1920 × 960 dark: 7 n selected, Prev selected with one row hovered, and light theme.

Part 3 — Correction 1
1. When a period has fewer recorded nights than its length, its label says how many it covers: "6 n" instead of "7 n" (selector button unchanged; the comparison text and the difference use the real count). Test it.
2. Keep the honest scale from 0.
3. Reminder of standing rule 1: no git command at all, not even typed by mistake.

Part 3 — Correction 2: the period change lost its animation
On the project lead's preview, changing the period (Prev · 7 n · 30 n) switches the differences (−1, =, +2) at once: the fade out and back in is gone, and the hollow dots and lines may no longer slide.
1. Find why (likely the rows or the component remount on a period change, or keys change, so transitions never run) and fix it so the DOM of the rows is kept and only values change.
2. Expected on each period change: the difference fades out, takes its new value and fades back in (as specified in Part 3, point 6); the hollow dot and the line slide to their new place (450 ms); the pill slides.
3. Test it in a real browser, not only in the simulated page: record that the elements are the same nodes before and after a change, and that their transitions run. Explain the cause in the report.

Part 4 — "You slept" as a 24-hour dial
The project lead chose a 24-hour dial for the first block of the Last night tab (column 1, top row). It replaces the large "7 h 48 min", the "22:45 → 06:47" chip and the score line, within the same space.
1. Left: a 24-hour dial (about 220 px): a ring with 24 hour ticks (longer every 6 hours) and the labels 00, 06, 12, 18 outside. On the ring, an arc in the Sleep coral from the time asleep to the wake time of the night shown, with rounded ends and a small white dot at each end.
2. In the centre of the dial: the duration ("7 h 48", hours and minutes in the big style, the units small and grey) and under it "22:45 → 06:47" in grey.
3. Right of the dial: "Score" (small grey label), the score in large figures, the difference with the 30-night average ("+7 vs 30-night avg", green when above, coral when below, grey when equal), and "Best in N nights" when it applies.
4. Animation on first display and when another night is chosen with "Go to a night": the arc draws from the time asleep to the wake time (1.1 s after 150 ms, cubic-bezier(.2,.8,.2,1)); the end dots fade in when the arc reaches them; the duration and the score count up from 0 (900 ms, ease-out). Hovering the arc shows a small box "Asleep 22:45 · up 06:47".
5. A night not recorded: the empty ring, "Not recorded" in the centre, no score.
6. prefers-reduced-motion: everything shown at once. Both languages. Sizes, colours, durations and easings are Studio tokens. The facts of the block (duration, asleep and wake times, score, its gap to the 30-night average, best in N nights) stay; the list-of-facts test follows.
7. The column keeps its height; nothing overlaps the bottom row.
Checks: tests for the arc angles (including a night that crosses midnight and one that starts after midnight), the not-recorded state and reduced motion; screenshots at 1920 × 960 dark and light, one mid-animation, and the phone.

Part 5 — "Score every night": header revealed on hover, and marked nights
Read: the Last night tab, its "Score every night" block and day matrix, the Social outings data, the Drinks daily data, the Calendar data and its event types, the Studio tokens.

A. Header (variant F of the project lead's prototype)
1. The title "Score every night" stands alone, with a small round "i" beside it. The chips "Avg … · 30 of 30 n", "Best 87", the legend row and the "7 nights: …" line are removed from view.
2. On hover or keyboard focus of the header, three figures slide in beside the title (opacity and 6 px from the left, 300 ms, cubic-bezier(.2,.8,.2,1)): "avg 76", "best 87", "7 n 81" (grey labels, white numbers; the real night counts as in Part 3 Correction 1 when nights are missing). Touch: a tap on the header shows them until the next tap.
3. The "i" opens a small box (hover, focus, tap) holding the legend: the four score levels, "No score", "Not recorded", and the meaning of each marker of part B.
4. Nothing is lost: the list-of-facts test reads these facts from the header and the box.

B. Marked nights in the matrix
1. A night is marked when the day it starts on (the evening before waking) is one of:
   - a Belgian public holiday: 1 Jan, Easter Monday, 1 May, Ascension, Whit Monday, 21 Jul, 15 Aug, 1 Nov, 11 Nov, 25 Dec (Easter computed in the domain layer, no outside call, no new dependency);
   - an eve: 24 Dec or 31 Dec;
   - a day with an outing logged in Social;
   - a day with at least one alcoholic drink;
   - a day off in the Calendar. First check how the Calendar marks a day off (event type, all-day event, a flag). If there is no such notion, stop and ask before building one.
2. Holidays are computed by a small domain module keyed by country, with Belgium the only country for now and the default; no country setting yet; no single-user assumption.
3. Marker: one small icon in the top-right corner of the square (about 7 px, a token), one per square by priority: holiday or eve (star) > day off (sun) > outing (two people) > drinks (glass). The icon stays readable on every score level (contrast check). The square's box lists every reason with its name: "New Year's Eve", "Christmas", "Outing", "3 drinks", "Day off".
4. The marker icons appear with the matrix, fading in after the squares (200 ms); reduced motion: at once.
5. Both languages for every name (« Réveillon du Nouvel An », « Noël », « Lundi de Pâques », « Sortie », « Congé »…).
Checks: unit tests for the Belgian holidays over 2025–2028 (Easter-based dates included), the priority, the night-to-day rule; screenshots at 1920 × 960 dark: header at rest, header hovered, the "i" box open, and the matrix with the demo data showing every marker kind (make the demo data include a Christmas, a New Year's Eve, an outing, a drink day and a day off if they do not).

Part 5 — Correction 1: the "i" and its box
1. The "i" is upright (not italic) and centred in its circle, optically and in both themes.
2. In the box, remove the sentence "A marker shows the day a night starts on, one per square:". Keep the levels, "No score", "Not recorded" and the four markers with their icons, more compact (tighter line height and gap, two columns if it fits).
3. The box never leaves the panel or the window: it opens below the "i" when there is room, otherwise above it, and shifts sideways to stay inside. Measure it at 1920 × 960 and 1440 × 800, both languages.
4. The removed sentence is not a fact of the list-of-facts test; if it was, drop it from the test.
Checks: screenshots of the box open at 1920 × 960 and 1440 × 800, dark.
Then run the final check as below.

Final check: run the full build, test and test:integration once, fix only what fails because of this series, finish docs/reports/0078-studio-polish.md (status, checks, every part), fold and delete docs/reports/0078-progress.md, and print the final report.

Part 6 — Last night: a compact, aligned bottom row
The bottom row of the Last night tab ("Score every night", "Hours per night", "Score per week") is not aligned: the matrix ends at about y 910, "Score per week" at 940 and "Hours per night" at 970 (1920 × 960), leaving empty space under the matrix and making the row taller than needed. The matrix has the right size; the two column charts must fit it.
1. One plot height for the row: the height of the matrix's 7 rows. The plots of "Hours per night" and "Score per week" use exactly that height: their squares are sized from it (same gap as the matrix; never larger than the matrix squares, smaller if needed). Their scales and target line are unchanged.
2. The tops of the three plots are on one line, and their bottoms on one line.
3. The labels under the columns (values and days or weeks, "in progress") sit on one baseline across both column charts, in the same text style; the matrix has no labels under it, so nothing hangs below the row except these two label lines.
4. The row is therefore shorter; the space under it in the panel is the standard 24 px.
5. Nothing else on the page changes. Whole columns (0076) and the hover of every chart keep working.
Checks: measure the tops, bottoms and label baselines at 1920 × 960 and 1440 × 800, both languages; tests of the touched modules; screenshots at 1920 × 960 dark and light.

Part 6 — Correction 1: the whole row fits the matrix block, lower on the page
The plots are now aligned, but the labels under the columns hang below the matrix. The project lead wants each block of the bottom row to have exactly the height of the "Score every night" block (title to the bottom of its last row of squares), and the row moved down.
1. Each block of the row (title, plot, labels) has the same top and the same bottom as the "Score every night" block. For "Hours per night" and "Score per week", the plot plus its two label lines fit in that height: the bottom of the label lines is on the bottom line of the matrix's last row; the plot is shorter accordingly (squares sized from it, same gap, never larger than the matrix squares). Their tops start on the line of the matrix's first row of squares (under the month labels).
2. Move the whole bottom row down: its bottom sits at the standard 24 px above the panel's bottom edge; the freed space goes between the top row ("You slept", "Night by night", "Last night") and the bottom row.
3. Nothing else changes; the page still fits 1920 × 960 without scrolling.
Checks: measure tops, bottoms and label baselines at 1920 × 960 and 1440 × 800, both languages; screenshots at 1920 × 960 dark and light.
