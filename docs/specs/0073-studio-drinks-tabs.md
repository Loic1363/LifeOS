Task 0073 — Studio Drinks in the layout of direction B

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: the five tabs and what each shows, where each fact of the eight current sub-pages goes (Soda included), how the page fits 1920 × 960, the panel and tabs, the colours, the charts reused or added, the phone layout, the addresses, tests and screenshots.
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
14. Any API or web instance you start for checks runs with every outbound setting cleared, exactly as the local preview does (Garmin key empty and sync off, YouTube, DeepL, MyMemory, Open Library contact, releases and updater settings empty, Dawarich settings empty, FILES_ROOT empty), and on a database you checked by its printed target. The test database address comes from the test launcher, never from .env. Never let a check reach an outside service with the project lead's keys.

Context
- Reports 0068 to 0072 accepted; Studio is the single new style (ADR-0047). The project lead wants the Studio Drinks page to look like direction B: docs/private/explorations/2026-12-19/b-drinks-1920.png, b-drinks-390.png and their source pages. That folder is private: never copy its images into the repository.
- What the reference shows, to reproduce with real data:
  - Five tabs at the top (Alcohol, Water, Coffee, Energy, Weight). Each carries its name, its current value and a small matrix of the last days. The open tab has the colour of the panel and flows into it, like the tab of a folder.
  - In the Alcohol tab: the alcohol-free counter in large figures with a segmented bar toward the longest stretch and its sentence; the day matrix since the start, with the number of drinks written in each square; a column of key figures for the month with chips; then "Drinks per week" in dot columns, "Alcohol-free days per week" in squares with the target line, and "Weight this month" in squares.
- The project lead's decisions:
  1. On Drinks, these tabs replace the drilled-down sidebar: the app sidebar stays the main menu while Drinks is open. Sleep keeps its drill-down (ADR-0046).
  2. Colours of direction B: blue for alcohol-free days, the current stretch and water (the Drinks colour of the sidebar), coral for drinks. Grey for days at zero and outlined squares for days not logged, as in Task 0072.
  3. The large rounded panel joined to the open tab, as in the reference.
  4. The number of drinks is written in each square of the day matrix (this also helps colour-blind reading).
- Studio lessons still apply: no notes under charts (short subtitles under a chart title, as in the reference, are allowed), two backgrounds plus the panel, the main view fits a 1920 × 960 page without scrolling, both languages, nothing lost (list-of-facts test).
- Read: ADR-0045 to ADR-0047, reports 0068 to 0072, the Studio Drinks sub-pages, their charts and the list-of-facts test, the day matrix and dot columns of Task 0072, the Studio tokens, the phone bar and bottom sheet.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Work (details to be set by the plan)
1. Drinks in Studio becomes one page with five tabs. Every fact of the eight current sub-pages (Overview, Drinks, Alcohol-free days, Energy, Water, Coffee, Soda, Weight) finds a place in a tab; the plan says where, Soda included.
2. The Alcohol tab reproduces the reference at 1920 × 960 without scrolling, in English and French, with weeks of 34 drinks too.
3. The other tabs follow the same language: key figures, a day matrix and the counting charts that fit their data.
4. Each tab has its own address (?view=), works with back and forward, and can be reached by keyboard (tab list semantics).
5. The phone layout: the plan proposes whether Drinks on a phone uses the tabs of b-drinks-390.png or keeps the floating bar, and asks.

ADR to record verbatim

--- BEGIN ADR-0048 ---
# ADR-0048 — Tabs on a Studio page

## Status
Accepted. Amends ADR-0046.

## Context
ADR-0046 made the Studio sidebar drill down into any page with sub-pages. For Drinks, the project lead preferred the layout of direction B: a few tabs at the top that already show their value and a small chart, joined to a large panel. He wants to compare both layouts in daily use before choosing.

## Decision
A Studio page may present its sections as tabs at the top of a panel instead of a drilled-down sidebar. Each tab shows its name, its current value and a small chart, and has its own address. On such a page the sidebar stays the main menu. A page never shows both at the same time. Drinks offers both layouts for now, chosen by a temporary setting; Sleep keeps the drilled-down sidebar.

## Consequences
Pages with few, comparable sections gain a summary at a glance in their tabs. Pages with many sections keep the drill-down. Keeping two layouts of Drinks doubles its maintenance until one is removed; the losing layout is removed in a later task.
--- END ADR-0048 ---

Acceptance criteria (final ones confirmed after the plan)
1. Drinks in Studio shows the five tabs and the Alcohol tab as in the reference, at 1920 × 960 without scrolling, in English and French; the sidebar stays the main menu.
2. The list-of-facts test passes with every fact placed in a tab.
3. Numbers in the squares of the day matrix; colours of direction B from tokens; contrast checks pass in dark and light.
4. Screenshots at 1920 × 960, dark and light, English: each of the five tabs; the Alcohol tab in French; the phone version.
5. Sleep, Atlas and other pages unchanged; no new dependency.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Sleep and other pages; Atlas; Today, Insights and Settings; any version change.

Save this spec verbatim in docs/specs/0073-studio-drinks-tabs.md, write the report in docs/reports/0073-studio-drinks-tabs.md, and print the full report at the end.

Addition 1 — Header of the Drinks page
- The header matches the reference: the title "Drinks" and the date on one line, and on the right an action button "Edit last drink" (pencil icon) that opens the existing editing of the latest drink. Reuse the existing edit flow; if Studio has no such flow, report it under "Open questions" and do not build one.
- On Drinks, the pill sentence under the title is removed: the tabs carry the values. Nothing it said may be lost; the plan says where each fact goes.
- Between the header and the panel there are only the five tabs. Acceptance criterion 1 includes this header.

Plan approved, with these answers and corrections.

Answers to your questions
1. Use the deep blue of direction B (#1d4561 or its token equivalent) for alcohol-free days. Record a written exception in the contrast check for this one mark, with the reason: filled versus outlined squares already separate alcohol-free days from days not logged. The current-stretch blue must keep at least 1.5 : 1 with it.
2. Show the latest 34 weeks with numbers; the title names the first day shown.
3. Soda goes in the Energy tab, as proposed.
4. Weight's day matrix shows the energy of alcohol and soda as body weight in grams, as proposed.
5. On the phone, Drinks uses the tabs of b-drinks-390.png. The floating bar and bottom sheet stay on every other page.
6. The darker page background on Drinks, as proposed (page #111111 / #f7f7f7, panel #191919 / #ffffff, closed tabs as in your table). Sleep keeps its current backgrounds; do not change it.

Corrections
7. The toolbar's two arrows: state in the report what they did. If they moved between days or periods, say where that function now lives; if it is lost, stop and ask before removing them.
8. "Edit last drink" when no drink has ever been logged: the button is disabled with an explanatory tooltip, in both languages. Add a test.
9. This task has several phases: keep docs/reports/0073-progress.md as standing rule 12 requires, and delete it at the end.
10. Everything else as in your plan, including the screenshots listed. Add one phone screenshot in light.

Correction 1 — Keep the current Studio Drinks layout available, switchable

The project lead wants to compare the new tabbed Drinks with the current drilled-down Studio Drinks before choosing.

1. Do not remove the current Studio Drinks sub-pages, their sidebar drill-down, toolbar, pill sentence or their tests. Your plan's removal of "parts used only by the old Drinks pages" is cancelled.
2. Add a setting "Drinks layout" in Settings, in the appearance section, shown only when the Studio style is selected: "Tabs" (default) or "Sidebar". It is stored on the server with the other display settings, per user, so it is the same on every device. Both languages.
3. "Sidebar" shows exactly today's Studio Drinks, unchanged. Atlas ignores the setting.
4. Addresses: each layout keeps its own ?view= values. An address belonging to the other layout opens the closest view of the active one (your mapping of old addresses applies to Tabs; the reverse mapping applies to Sidebar). No error page.
5. Tests: the setting is saved and read back; each layout renders with it; switching does not change Sleep or Atlas; the list-of-facts test passes for both layouts.
6. Screenshots: add one of the setting in Settings at 1920 × 960 in dark.
7. This setting is temporary. Note it under "Proposals for later specs" as "remove the losing Drinks layout once chosen".
8. Replace the ADR text in the spec with this one, recorded verbatim:

--- BEGIN ADR-0048 ---
# ADR-0048 — Tabs on a Studio page

## Status
Accepted. Amends ADR-0046.

## Context
ADR-0046 made the Studio sidebar drill down into any page with sub-pages. For Drinks, the project lead preferred the layout of direction B: a few tabs at the top that already show their value and a small chart, joined to a large panel. He wants to compare both layouts in daily use before choosing.

## Decision
A Studio page may present its sections as tabs at the top of a panel instead of a drilled-down sidebar. Each tab shows its name, its current value and a small chart, and has its own address. On such a page the sidebar stays the main menu. A page never shows both at the same time. Drinks offers both layouts for now, chosen by a temporary setting; Sleep keeps the drilled-down sidebar.

## Consequences
Pages with few, comparable sections gain a summary at a glance in their tabs. Pages with many sections keep the drill-down. Keeping two layouts of Drinks doubles its maintenance until one is removed; the losing layout is removed in a later task.
--- END ADR-0048 ---

Update your plan accordingly and continue; no need to stop for approval unless this affects the architecture beyond the above.
