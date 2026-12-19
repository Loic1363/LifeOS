Task 0067 — Language: French and English, part 1

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: the message catalogues and their typing, how a missing translation fails the build, plurals, dates, numbers and units per language, how API sentences reach the user in the chosen language, the language setting (storage, API, applying it at once on every device), the glossary of terms kept in English, the exact list of screens covered in this part and in part 2, French writing rules, tests and screenshots.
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
- 0.12.1 is in production. ADR-0001 makes the interface English-only with no localization layer; this task adds French and English for the interface. Code, identifiers, documentation, specs, ADRs and reports stay in English.
- The project lead uses LifeOS on a PC and a phone. Choosing French once must show French everywhere, after a reload on any device.
- Terms that stay in English in both languages: product and style names (LifeOS, Atlas, Classic, Source), Garmin's own terms (Body Battery), and the deliberately English vocabulary named by the project lead, at least "Level" (as in "Level 2") and "Insights". The plan proposes the full glossary for approval.
- Text typed by the user (names of routines, places, charts, calendars, books) is never translated.
- Read: ADR-0001, ADR-0007, ADR-0030, ADR-0036, docs/architecture.md, the settings domain, route and Settings page, style/format (dates, numbers, units), the frame (sidebar, top bar, menus), Today in every style, Insights and its seven tabs, every API module that builds sentences for the user (insights, chart sentences, Drivers, Best days, Aftermath, Progress), the cautious-words tests, the preview demo data.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — The language system
1. Typed message catalogues for English and French, without any new dependency. Every message exists in both languages; a missing or extra key fails the type check and a test.
2. Plurals with Intl.PluralRules; dates, weekdays, months, numbers, decimals and units with the Intl APIs, following the language: in French "19 déc.", "lundi", "1 234,5 km", the 24-hour clock, the decimal comma, French typographic spacing before ":", ";", "?", "!" and French quotation marks.
3. Sentences built by the API are delivered in the chosen language. The plan chooses between structured messages translated by the web app and sentences built by the API in the chosen language, and explains why. The cautious-words tests cover both languages.

Part B — The setting
1. Settings gains "Language" in the existing style, with "English" and "Français", each written in its own language.
2. The choice is stored on the server with the other user settings, applies at once without a reload on the device where it is changed, and on every other device at its next load. English stays the default for a new installation; an existing installation stays in English until changed.
3. The document language attribute follows the choice.

Part C — Screens of part 1
Translate completely, in both languages: the frame (sidebar, top bar, account menu, search, notifications, Sync Garmin), Settings (every section), Today in every style, Insights with its seven tabs and every sentence they show. Every other screen keeps working in English and is listed for part 2 (Task 0068).

Part D — French quality
Natural, short French with the same tone as the English: no word-for-word translation. Labels keep their size and alignment; where French is longer, the layout adapts without truncation or overlap at 1920, 1440 and 390 px. The plan lists the screens most at risk.

ADR to record verbatim

--- BEGIN ADR-0044 ---
# ADR-0044 — French and English interface

## Status
Accepted. Amends ADR-0001 for the user interface only.

## Context
ADR-0001 made LifeOS English-only, with no localization layer. The project lead prefers to use LifeOS in French on some days and in English on others, and the project aims to serve other people later. Code, documentation and the project's written process stay in English.

## Decision
The user interface is available in English and French. The choice is a user setting stored on the server, so every device shows the same language. Interface texts live in typed message catalogues, one per language, with no new dependency; a missing translation fails the build. Dates, numbers, plurals and units follow the language through the platform's Intl APIs. Texts built by the API for the user are delivered in the chosen language. Product names, Garmin's own terms and a small glossary of deliberately English terms, such as "Level" and "Insights", stay in English in both languages. Text typed by the user is never translated. English remains the default.

## Consequences
Every new screen and every new sentence is written in both languages. Layouts must hold longer French labels. Adding a third language later means adding one catalogue and its formats.
--- END ADR-0044 ---

Acceptance criteria (final ones confirmed after the plan)
1. Switching to Français shows the part 1 screens fully in French at once, and on another device after a reload; switching back shows English.
2. No missing key in either language (type check and test); the glossary terms stay in English.
3. Dates, numbers, plurals and units follow the language (tested).
4. Screenshots in French and in English: Today (Atlas) and Insights Overview at 1920 (default and dark) and 390; Settings with the Language section; Drivers and Progress at 1920 in French.
5. No new dependency; colours and sizes from tokens; no request leaves the machine.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Screens of part 2 (Task 0068); translating user-typed text; a third language; any change of layout beyond what longer French labels need; any version change.

Save this spec verbatim in docs/specs/0067-language-french-english.md, write the report in docs/reports/0067-language-french-english.md, and print the full report at the end.

Plan approved, including the new language layer (choice 1), with these answers.

1. Address the user with "vous".
2. Insights tab names in French: Vue d'ensemble, Toutes les mesures, Mes graphiques, Habitudes, Meilleurs jours, Lendemains, Progression. "Insights" itself stays in English.
3. Glossary: exactly the list of choice 18 (LifeOS, Atlas, Classic, Source, Body Battery, Level, Insights, service names, RESET). Nothing else stays in English.
4. The whole "Log day" panel is in part 1, including its Learning, Gym and add-word parts.
5. Built-in exercise names stay in English until part 2.
6. The reward chest waits for part 2.
7. Everything else as planned: catalogues typed from English, whole-sentence messages, useWording passed explicitly, part 2 screens in an English scope with lang="en", fr-FR formats with "1er", English output unchanged, non-breaking spaces handled, API sentences built in the chosen language with language=en|fr and a cache per language, cautious words in both languages ("va de pair avec"), the 80-character limit for French chart sentences, error codes translated by the web app, the app_settings.language migration with 'en' by default, GET and PUT /api/settings, immediate apply with rollback on failure, local copy for first paint, <html lang>, the "Language / Langue" section after Appearance, the typography test, the screens at risk checked at 1920, 1440 and 390, the screenshots including Classic and Source in French, the phases and the progress file. Record ADR-0044 verbatim and update docs/architecture.md and the ESLint boundaries for the new layer.

Proceed. Keep docs/reports/0067-progress.md up to date between phases.

Correction 1 — Task 0067

Unrelated fix found in CI: apps/api/src/domain/statistics/readings-reliability.spec.ts, "random series without any link" over 120 days, took 5.4 s on GitHub's runner and failed the default 5 s limit; it passed elsewhere on the same code. Report 0067 also saw 19 tests fail on 5 s limits while the machine was busy.

1. Make the three random-data trials of readings-reliability.spec.ts lighter (fewer draws), so that each one runs in well under 2 s on this PC, while still checking the targets of Task 0066 with a margin that cannot fail by chance (fixed seed). Report the old and new durations and draw counts.
2. Do not raise any time limit.
3. Measure the full unit suites once, alone, and list the 15 slowest test files and the 15 slowest single tests with their durations. Change nothing else; this list is for a later spec.

Checks: run readings-reliability.spec.ts five times in a row, then lint and format:check. Append a "Correction 1" section to docs/reports/0067-language-french-english.md (or complete it if it exists) and print that section.
