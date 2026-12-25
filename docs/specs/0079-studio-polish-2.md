Task 0079 — Studio polish series 2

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
- Keep docs/reports/0079-progress.md up to date after each part (parts done, files touched).
- Never stop or change the project lead's local preview; use your own ports for checks. If the full build would empty the folder the running preview uses, build the parts separately as in Task 0078.

Context
- Task 0078 accepted, merged and released as 0.19.0. Read docs/reports/0078-studio-polish.md for the current Sleep Last night tab (bottom row of Part 6).
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part 1 — Last night bottom row: hours coloured by score, weeks as a bar list
The project lead chose a new bottom row from a prototype. "Score every night" (the matrix and its header) stays exactly as it is. The two square-column charts are replaced.
1. Middle block, title "Hours and score per night" (French « Heures et score par nuit »): one rounded bar per night for the last 14 nights, width about 24 px, corner radius about 6 px. Height = hours slept on a scale from 0 to 10 h. Colour = the night's score level, with the same four coral levels as the "Score every night" matrix (a night with no score: the grey of "No score"; a night not recorded: no bar, an outlined empty slot). The nightly sleep goal is a dashed line labelled with its value ("8 h") at its right end; no goal set, no line. Under each bar, on one baseline: the hours with one decimal (bold) and the day of the month (grey; the last night in bold).
2. Right block, title "Score per week": a list of the last 6 weeks, one row each: the week label (W47) in grey, a horizontal bar on a track (score on a fixed 0 to 100 scale, rounded ends, Sleep coral; the current week in the brighter coral), and the average score in bold at the end. The current week's label adds "in progress" in grey only in the box (tooltip).
3. Alignment rule of Part 6 (Task 0078) unchanged: each block has the top and bottom of the "Score every night" block; the bar chart's plot plus its two label lines fit that height; the week list is spread over that height (rows evenly spaced).
4. Animation: on first display and when another night is chosen, the bars grow from the baseline one after another (700 ms, 35 ms apart, cubic-bezier(.2,.8,.2,1)); the week bars grow from the left (60 ms apart). Hover or focus on a bar or a week row: the others fade to 40 % and a box shows "Wed 24 Dec · 9.5 h · score 47" or "W51 · avg score 64". Touch: a tap shows the box. Reduced motion: no movement.
5. Both languages; tokens for every size, colour, duration and easing; the list-of-facts test keeps every fact (hours per night, score per week, the goal) and reads the score of each night from the bar's box.
6. The squares components these two charts used stay if other pages use them; remove only what nothing uses any more.
Checks: tests for the colour of a bar from its score, the goal line, a night without score and a night not recorded, the week bar widths; measure the alignment at 1920 × 960 and 1440 × 800; screenshots at 1920 × 960 dark and light, one mid-animation, one with a bar hovered.

Part 2 — Duration tab: 30-night strip, record bars, matrix header and loupe hover
The project lead chose from a prototype. Duration tab of Studio Sleep, top row.
A. "Average, 7 nights" block (column 1)
1. Keep the large "7 h 05 min". Remove the chips "Target 8 h · met 1 of 30" and "−55 min a night".
2. Under it: the line "Last 30 nights against your 8 h goal" (grey), then 30 thin rounded bars side by side, one per night (oldest left, last night right): green (the good-news green token) when the night reached the nightly sleep goal, the Sleep coral levels otherwise (deeper when further below), an outlined slot for a night not recorded. Under the bars, one row: "1 at goal" (number in green) on the left, "−55 min a night" (value in coral) on the right. Hover or tap on a bar: its box gives the date and hours. The bars appear one after another (18 ms apart).
3. No goal set: the bars all use the coral levels, the line reads "Last 30 nights", and the row shows only the 7-night average gap if it exists ("No target" otherwise).
B. "Last 30 nights" block (column 3)
1. "Average" (grey label) and "7 h 04 min" in large figures.
2. "Longest" and "Shortest": for each, the grey label on the left and the date on the right on one line ("Fri 25 Dec"), the value in large figures under it, and a thin bar on a 0 to 9 h scale (longest in the bright coral, shortest in the deep coral) crossed by a short white line at the 30-night average. The bars grow from the left on display. Hovering the white line or the bar shows "30-night average 7 h 04". No explanatory sentence under the block.
C. "Hours every night" matrix (column 2)
1. Header as on Last night (Task 0078 Part 5, RevealHeading and InfoTip, same animation): the title alone with the round "i"; on hover, focus or tap, three figures slide in beside the title: "avg 7 h 04 · longest 8 h 02 · 7 n 7 h 05" (real night counts when nights are missing). The "i" box holds the key in two columns: the four hour levels (Under 6 h, 6 to 7 h, 7 to 8 h, 8 h and over) and "Not recorded" on the left; the four marker icons on the right. Remove the legend row and any explanatory text from view.
2. Marked nights: the same corner badges as the Last night matrix (holiday or eve, day off, outing, drinks; one per square by priority; reasons listed in the square's box).
3. Loupe hover: the hovered square scales to 1.32, its direct neighbours to 1.14, the next ring to 1.05 (180 ms, cubic-bezier(.2,.8,.2,1)), the hovered one above the others; leaving returns them; the box shows the date, the hours and the marker reasons. Keyboard focus does the same; reduced motion: no scaling, box only; touch: a tap shows the box.
D. "Go to a night": opening it no longer scrolls the page (the 66 px jump of report 0079 Part 1). Find the cause and fix it without changing how the picker works.
Both languages; tokens for everything; the list-of-facts test keeps every fact (average, gap, nights at goal, longest and shortest with their dates, the levels).
Checks: tests for the 30-night strip colours with and without a goal, the record bars and the average line, the loupe scale per ring, the header reveal and key; screenshots at 1920 × 960 dark and light, header hovered, the "i" box open, one square hovered with its neighbours scaled, and the phone.

Part 3 — Stages tab: deep sleep as a ring, REM/Light/Awake with 7-night mini bars
The project lead chose from a prototype. Stages tab of Studio Sleep, top row, columns 1 and 3 only; "Stages, last 14 nights" and the bottom row do not change.
A. Column 1, "Deep sleep last night"
1. A ring (about 140 px) showing the whole night: four arcs in order deep, REM, light, awake, clockwise from the top, each in its stage colour and proportional to its share; the deep arc is thicker (about 16 px against 10 px). In the centre: the deep sleep duration ("1 h 25", hours and minutes in the big style, units small and grey) and "deep · 17 %" in grey.
2. Right of the ring: "▲ Best in N nights" in green when it applies, then "17 % of the night" in grey. No chips.
3. Animation: the arcs draw one after another (about 1 s each, 200 ms apart, cubic-bezier(.2,.8,.2,1)) on display and when another night is chosen. Hover or focus on an arc: it thickens slightly and a box shows the stage, its duration and share. Touch: tap. Reduced motion: shown at once.
B. Column 3, REM, Light and Awake (chips removed)
1. For each stage, one row: on the left the grey label, the value in large figures ("1 h 41") and one grey line "20 % · +1 vs 30 n" (difference in points with the 30-night average share; green when better, coral when worse, grey for Light and for equal; REM more is better, Awake less is better) followed by "· best in N nights" in green when it applies. On the right, the stage's minutes for the last 7 nights as small rounded bars (last night full colour, the others at 45 % opacity).
2. The facts the chips held stay: the 30-night average duration and the longest and shortest nights with their dates go to the box of the row (hover, focus, tap). Hovering a mini bar shows its date and minutes.
3. Animation: the mini bars grow from the baseline (40 ms apart) on display and when another night is chosen; hover dims the others.
C. Both languages; tokens for everything; the list-of-facts test keeps every fact; nothing else changes.
Checks: tests for the ring arcs (shares, order, a night with no awake time), the difference colours per stage, the mini bars; screenshots at 1920 × 960 dark and light, mid-animation, an arc hovered, a row's box open, and the phone.
