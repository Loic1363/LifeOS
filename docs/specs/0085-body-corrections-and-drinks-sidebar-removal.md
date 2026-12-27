Task 0085 — Body visual corrections and removal of the Drinks sidebar layout

Mode: direct implementation. The task has two independent phases (Parts A–C, then Part D): keep docs/reports/0085-progress.md up to date (rule 12).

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

Context
- Report 0084 accepted and released. This task corrects the look of the Studio Body page delivered by task 0082 (ADR-0052), and removes the Drinks sidebar layout kept as a temporary option by ADR-0048. Atlas, Classic and Source are unchanged.
- Read: docs/architecture.md (The Studio window, Settings), ADR-0048, ADR-0050, ADR-0052, report 0082, features/areas/studio/body (BodyInTabs, WeightTab, PlanTab, PatternsTab, body-tab-summaries, plan-tab-view, patterns-view, weight-tab-view, body-trend), ui/studio/tabs (WeightPlanChart and its model, MiniBars, ZeroBars, ComparedBars), style/studio/studio-tabs-tokens and its contrast and look tests, features/areas/studio (StudioDrinks, DrinksInSidebar, DrinksInTabs, use-drinks-layout and the Drinks files next to them), features/settings (SettingsPage, DrinksLayoutChoice, use-setting-choice), the drinksLayout setting in packages/contracts, apps/api (domain/settings, settings controller and response, prisma-settings-repository, demo seeding) and apps/api/prisma/schema.prisma, apps/web/test (fake-api, studio-fixtures).
- The project has no user model: queries are scoped to the installation's database, as everywhere. New code must not make a later user scope harder.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — Weight chart: the line as before, with milestone badges
1. The weight line goes back to how it looked before task 0082: one line through the daily weigh-ins, thin, in the primary text colour, with the parts above the plan corridor in the existing "over plan" token. Use the same line rule as the previous page (the one Atlas still uses). The hatched corridor, start and target labels, today marker, dashed projection, period selector, cursor and day box stay as they are.
2. The 7-day trend is no longer drawn as a line. It still feeds the milestone rule, the figures, the Plan tab and the Patterns tab, unchanged.
3. Milestone badges stay, with the same rule (first day the trend is under each whole kilogram), drawn on top of the line at that day's position. Look: a circle with the panel colour as fill, a ring in the Body accent (step "two" of the Body area token: #d86e41 in dark, its light-theme equivalent in light), and the kilogram number in the primary text colour. Keep the current badge size unless it no longer fits; report any change.
4. When a milestone day has no weigh-in, place the badge on the line at the nearest earlier weigh-in, or on the trend value if there is none. Report what you chose.
5. No entrance motion on this chart at all: no line draw, no fade, no badge pop. Remove the data-draw, data-fade and data-pop entrance code and the motion tokens used only by it. The chart is complete on its first frame, on load, on period change and on tab change.
6. In the report, describe in two sentences the cause of the broken line animation the project lead saw, so it is not repeated elsewhere.

Part B — Tab mini charts match their tab's chart
1. Each Body tab's mini chart shows the same series as the main chart of that tab, with the same colour role per bar:
   - Plan: the same 14 weeks as "trend per week" on the Plan tab (replace the monthly series), with the same rule for accent and grey bars.
   - Patterns: the same weekday differences as "Each weekday against your trend, 12 weeks", with the same rule (zero and gains grey, losses in the accent).
   - Weight: unchanged series (60-day trend).
2. One pure, tested function per series decides the colour role of a bar ("accent" or "neutral"), and both the main chart and the mini use it. No second rule.
3. MiniBars gains a way to colour each bar by role ("accent" or "neutral") without changing the other areas' pages.

Part C — Body colours
1. Accent bars in the Body page (Plan trend per week, Patterns weekday differences, the three tab minis) use step "two" of the Body area token instead of the pale steps used now. Neutral bars use the existing neutral grey mark.
2. Keep every Body tab readable: run the contrast and look tests, and adjust the light-theme step if a test fails. Report the final values for dark and light.
3. Nothing else in Studio changes colour.

Part D — Remove the Drinks sidebar layout
1. Studio Drinks always uses the tabs layout (DrinksInTabs). Remove the sidebar layout entirely: DrinksInSidebar, use-drinks-layout, the layout switch in StudioDrinks, and every module, style, token, message (English and French) and test used only by the sidebar layout. Before deleting a module, check it has no other user; shared parts used by the tabs layout or by other pages stay. Sleep and every other page are unchanged.
2. Settings: remove the "Drinks layout" choice (DrinksLayoutChoice, its section in SettingsPage, the drinksLayout key in use-setting-choice, its messages).
3. Contracts and API: remove drinksLayout, DRINKS_LAYOUTS, DEFAULT_DRINKS_LAYOUT and the DrinksLayout type from packages/contracts, the domain settings, the settings request and response, the repository and the demo seeding. A settings update that still sends drinksLayout is accepted and the field ignored (tested), so an open older page does not fail.
4. Database: a new Prisma migration drops the drinks_layout column from the settings table; update schema.prisma. The old drinks-layout migration test is removed or rewritten so the migration history still applies from an empty database (tested with the existing migration tests on lifeos_test).
5. If the data export or import includes settings, an export made before this task still imports (the old field is ignored); report whether this applied.
6. Test helpers: remove drinksLayout from fake-api and studio-fixtures; tests that relied on the sidebar default now render the tabs layout or are removed with the code they covered.
7. docs/architecture.md: remove the mentions of the Drinks sidebar layout and its setting.
8. Record ADR-0054 below verbatim. In ADR-0048 change only the Status line to "Accepted, amended by ADR-0054".

ADR to record verbatim
--- BEGIN ADR-0054 ---
# ADR-0054 — Drinks keeps only the tabs layout

## Status
Accepted

## Context
ADR-0048 let Studio Drinks offer two layouts, tabs and a drilled-down sidebar, chosen by a temporary setting, and planned to remove the losing layout in a later task. Every Studio area page now uses tabs, and the tabs layout of Drinks is the one in use.

## Decision
Studio Drinks uses only the tabs layout. The sidebar layout, its setting, its stored column and the code used only by it are removed. A settings update that still sends the old field is accepted and the field ignored.

## Consequences
Drinks has one layout to maintain and Settings loses an option that only applied to Studio. Returning to a sidebar layout would mean rebuilding it. The settings table loses one column through a migration.
--- END ADR-0054 ---

Acceptance criteria
- The weight line is the daily weigh-in line in the text colour, red above the corridor, with orange-ringed milestone badges, matching the pre-0082 line plus badges.
- No Animation is started by the weight chart (a test asserts element.animate is never called for it); the chart is complete on first render with and without reduced motion.
- The Plan mini shows 14 weekly bars and the Patterns mini 7 weekday bars, each bar with the same role as its main-chart bar (tested through the shared role functions).
- Accent bars use Body step "two"; neutral bars are grey; no pale peach remains on the Body page.
- No reference to drinksLayout, DrinksInSidebar or the Drinks layout setting remains in apps, packages, tests or docs/architecture.md (search reported); the migration applies on lifeos_test from empty; a settings update with drinksLayout succeeds and ignores it.
- Studio Drinks shows the tabs layout; Settings shows no Drinks layout section in any style.
- Atlas, Classic and Source Body and Drinks pages are pixel-identical to before (screenshots).
- Contrast and look tests pass; full web and API suites, lint and build pass.
- Screenshots: Studio Body Weight, Plan and Patterns at 1920 and 390 px, dark and light; one hover on a closed Body tab showing its mini; Studio Drinks at 1920 px; Settings Appearance at 1920 px in Studio.

Out of scope
- Any change to the Weight figure strip, the Plan ring, timeline or pace bars, the Patterns matrix, or the Body data rules.
- Any change to the Drinks tabs layout.
- Other areas' pages, Learning, Gym, Insights.
- Tab hover motion (unchanged).

Save this spec verbatim to docs/specs/0085-body-corrections-and-drinks-sidebar-removal.md and your report to docs/reports/0085-body-corrections-and-drinks-sidebar-removal.md, then print the full report at the end.
