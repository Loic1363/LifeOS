Task 0055 — Atlas style, part 1: Today page frame, level hero and key figures

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: how Atlas is registered and what it overrides (component by component), the page frame (two columns with a right rail, its widths at 1920, 1440, 1280 and 390 px), the hero (radar, level, segmented bar, change line, sparkline, milestone), the key figures row, the level rule and its edge cases, what the right rail holds in this part, tests.
2. Your questions as a separate numbered list.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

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

Context
- A third style, Atlas, will become the default style. It changes the arrangement of Today only; fonts, colors, tokens and themes are unchanged (ADR-0036). Classic and Source are frozen: they keep working but receive no new feature and need no pixel comparison, only their existing tests passing.
- The target design is docs/private/references/atlas-today.png (a private file, never committed; never copy it, describe it or reproduce any place name or map from it in the repository). Read it as the reference. Its "On the road" block is out of scope until a later task and must not appear.
- Atlas is delivered in two parts. This part: the Today page frame (main column and right rail), the hero, and the key figures row. Part 2 (later): the weekly targets as rings, the day list in Atlas, the "Logged today" rail, and Atlas as the default style. Until part 2, the parts of Today that Atlas does not override yet stay as they are in Classic.
- Read: docs/architecture.md (Styles, The Source hero, Today: the day list, Evolution score, Milestones), ADR-0036, features/today and features/today/source, ui/RingGauge, ui/charts, ui/KpiCard, ui/MilestoneCard, ui/fitting, app/style-overrides.ts, style/interface-styles, the score and score history routes, the records route, the preview demo data.
- Data safety: never write to lifeos; check the printed database target before any writing command; never open or print .env; never query port 4000. If the project lead's preview is running, build in a scratch copy.

Part A — Registration
1. Register the style "atlas" with the label "Atlas" beside Classic and Source, selectable from the profile menu and Settings → Appearance. Not the default yet.
2. Override what is needed so that Atlas can lay out Today as a main column and a right rail; present the mechanism in the plan.

Part B — Hero (main column, top), from the reference
1. A radar with three axes, Health, Learning and Social, each at its share of its maximum, with the pillar's name, percentage and points at its vertex in the pillar's area color.
2. "Evolution score", then the level very large ("Level 8"), the score ("824 / 1000"), and the level a month ago ("up from level 6 a month ago", or "same level as a month ago", or "down from …").
3. Top right: the change over 30 days as a chip and a small sparkline of the score history.
4. A segmented bar of ten segments, one per 100 points, filled to the score; under it "<n> points to level <next>" and "Biggest gain this month: <pillar> +<points>".
5. The next milestone line with its progress bar, as in the reference.

Part C — Key figures row
Five figures as in the reference: Weight, Sleep score, Steps, Resting heart rate, and "Alcohol-free for" (the running stretch, with how long until the record). Equal columns, aligned with the hero, compact type as in Source. The figure opens its area page.

Part D — Right rail, this part
The rail exists at its final width. In this part it holds the Records list (reuse the Source records logic and fitting). "Logged today" comes in part 2; "On the road" in a later task.

Part E — Level rule
Level = floor(score / 100), from 0 to 10. Present in the plan how 0 and 10 are shown, the wording at a level boundary, and where the rule lives (domain, one module, tests).

Part F — Phone and themes
At 390 px the blocks stack: level and radar, key figures, records. Both themes. No horizontal scroll.

ADR to record verbatim

--- BEGIN ADR-0039 ---
# ADR-0039 — Atlas style and score levels

## Status
Accepted. Extends ADR-0036.

## Context
The project lead wants a new arrangement of Today, built on a target design kept privately, with a two-column page, a radar of the three pillars and a level that is easy to read. Classic and Source are complete; maintaining every new feature in three styles costs too much.

## Decision
A third style, Atlas, is added. It changes the arrangement of the interface only; fonts, colors, tokens and themes are shared. Atlas becomes the default style once its Today page is complete, and the other styles stay selectable. From then on, new features are built for Atlas only; Classic and Source are frozen and keep working. In Atlas, the level shown with the evolution score is the score's hundreds: floor(score / 100), from 0 to 10. The level of the character in Milestones is a separate notion and is named "Character level" wherever both could be confused.

## Consequences
Today in Atlas is a main column and a right rail. Features that exist only in Atlas are absent from Classic and Source by design. Two levels exist in the product with distinct names.
--- END ADR-0039 ---

Acceptance criteria
1. Atlas is selectable; Classic and Source tests pass unchanged.
2. The hero, key figures and records match the reference in arrangement and hierarchy, with demo data, at 1920 and 390 px, both themes.
3. The level rule is a tested domain module; edge cases 0, 99, 100, 999 and 1000 covered.
4. No place name, map or content of the private reference appears in the repository.
5. Build, lint, format:check, test and test:integration pass.

Out of scope
- Weekly targets, day list, "Logged today", Atlas as default (part 2); "On the road" and Dawarich (later); Character page wording (part 2).

Save this spec verbatim in docs/specs/0055-atlas-today-top.md, write the report in docs/reports/0055-atlas-today-top.md, and print the full report at the end.
