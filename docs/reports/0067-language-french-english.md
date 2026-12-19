# Report 0067 — Language: French and English, part 1

## Status

Done. Every acceptance criterion is met and every check passes.

- **Settings has a "Language" section**, after Appearance: English or Français. The page changes at once, the choice is stored by the installation, and another device follows when its page is reloaded.
- **In French:** the menu and the top bar, the three tabs of Settings, the Goals and Profile panels, Today in Atlas, Classic and Source, the whole Log day panel with its learning, word and gym parts, and the seven tabs of Insights with the chart editor.
- **The sentences written by the API are in French too**, with the same facts and the same careful wording: "Défavorable : au moins un verre d'alcool va de pair avec un score de sommeil plus bas la nuit suivante (−10 points)."
- **Nothing changes in English**, in the wording or in the layout.

Three things to know before you switch:

- **The part 2 screens stay in English** inside a French frame: the eight area pages, Gym, Learning, Calendar, Routines, Files, Character, Achievements, Shop, the reward chest and the Style guide.
- **Date fields follow the language of the browser**, not the one of LifeOS. The browser draws them. All other dates follow LifeOS.
- **A chart added in French keeps its French title** ("Sommeil") after a switch back to English, because its title is yours to edit.

## Checks

All ran on 19 December 2026.

| Check | Result |
| --- | --- |
| `npm run build`, `lint`, `format:check` | Pass |
| `npm run test` | Passes. Contracts: 523 tests (522 before). API: 5023 passed, 2 skipped (4988 and 2 before). Web: 4094 (3933 before). Unchanged: updater 202, release tool 23 |
| `npm run test:integration` | Passes: 425 tests (422 before). Target line: `Database target: host 127.0.0.1:5432, database lifeos_test` |
| Live run | API on 4100, web on 5174, headless Edge, demo data, scratch database, the 14 outbound variables empty |

An earlier full run, made while lint and Docker were also running, had 19 failures besides one contracts test that still expected the 60-character limit. Nearly all were 5-second time limits. The failed files then passed on their own. One of them, the language put back after a failed save, read the page too early; the test now waits. The results above come from the run made afterwards, alone.

## Acceptance criteria

1. **Switching.** Checked in the browser. French appears within 150 ms. A browser without a local copy opens in French from the stored choice. Switching back shows English and stores `en`.
2. **No missing message, glossary in English.** A message missing in French fails the type check. Tests compare both catalogues, check the French typography, and look for English words left on the page in the frame, Settings, Today in the three styles, Log day and the seven tabs. Every error code of the API, every failed operation and every refused plan has a French text.
3. **Dates, numbers, plurals and units follow the language.** Tested, for example "1er déc.", "−0,5 kg/semaine" and "10 432" steps. Number fields show a comma in French and accept a comma or a point in both languages.
4. **Screenshots** are listed below.
5. **No new dependency; colours and sizes from tokens; no outside request.** The browser runs asked for no outside address.
6. **Build, lint, format:check, test and test:integration pass.**

## Layout

Every screen of part 1 was measured in French at 1920, 1440 and 390 px. No page scrolls sideways. Four places needed room for longer words, and the changes apply in French only:

| Place | Change |
| --- | --- |
| Area chip of the day list, Classic and Source | Slightly wider column, so "Apprentissage" is complete |
| Key figures of Atlas at 390 px | Long texts wrap |
| Legend of "Toutes les mesures" at 390 px | Long names wrap |
| First column of "Lendemains" at 1440 px | Wider, so "Fréquence cardiaque au repos" is complete |

Two things are as in English: the row of Insights tabs slides sideways at 390 px, and one long detail of the Atlas day list is shortened at 1440 px.

## Screenshots

In `docs/reports/0067-language-french-english/`, with demo data. Names typed by the user, such as "Evening run", stay as typed.

| Screen | Files |
| --- | --- |
| Today, Atlas | `today-atlas-fr-1920`, `-fr-1920-dark`, `-fr-390`, `-en-1920`, `-en-1920-dark`, `-en-390` |
| Insights, Overview | `insights-overview-fr-1920`, `-fr-1920-dark`, `-fr-390`, `-en-1920`, `-en-1920-dark`, `-en-390` |
| Settings, Language | `settings-language-fr-1920`, `settings-language-en-1920` |
| Drivers and Progress | `insights-drivers-fr-1920`, `insights-progress-fr-1920` |
| Today, Classic and Source | `today-classic-fr-1920`, `today-source-fr-1920` |
| Log day panel | `log-day-fr-1920` |

## What was built

- **Web, language layer** (`apps/web/src/language`): the messages in English and French. English defines the type, French must match it. Messages are whole sentences.
- **Web, formats and components:** formats exist per language; components read `useWording()` and view functions receive it. `EnglishScope` keeps the part 2 screens in English, marked `lang="en"` for screen readers.
- **API:** `app_settings.language` (migration `20261219120000_interface_language`, `en` at first) and `language` in `GET` and `PUT /api/settings`. The chart sentences and the five Insights requests take `language=en` or `fr`; without it, they use the stored choice.
- **Documents:** ADR-0044 as you dictated it, `docs/architecture.md` (new layer, section "Languages" with how to translate a screen), `docs/features.md`, `docs/README.md`. The progress file is folded in here and deleted.

## Deviations

- **The section title is translated:** "Language" in English, "Langue" in French. The two choices always read "English" and "Français".
- **"Gym" stays "Gym" in French.** It is not in your glossary, but it is also a French word.
- **General French sentences replace some English details.** The API sends the reason why a fresh start or its undo is unavailable as an English text without a code, so French shows a general sentence. The same goes for most refused values in a field ("Cette valeur n'est pas acceptée."). For a failed update, the original message stays readable in the details.
- **French names the runbook but not its sections**, because the runbook is in English.
- **The contracts accept chart sentences up to 80 characters**, the French limit. English keeps 60, checked in the API tests.
- **The part 2 area pages ask the API for English**, whatever the choice, so that a page never mixes both languages.

## Worth knowing

The development database had not been shut down cleanly on 18 December at 20:39 UTC, before this task started Docker. PostgreSQL recovered by itself on start and the integration tests then passed on `lifeos_test`. I did not read or write `lifeos`.

## Proposals for later specs

- **Part 2 (Task 0068):** the remaining screens and the built-in exercise names.
- **Codes for the fresh start and undo reasons**, so that French can give the exact reason.
- **A date field drawn by LifeOS**, so that dates to type follow the language as well.

## Correction 1

Done on 19 December 2026. The three random-data trials now use 10 draws instead of 25 and take less than half the time. No time limit was raised. **GitHub's runner is not checked yet**: at the same pace as before, the trial that took 5.4 s there should take about 2.2 s.

### The three trials, old and new

One draw is a full set of random series, read in Drivers, Best days and Aftermath. Durations are on this PC, with the file run alone.

| Days | Draws, old | Draws, new | Duration, old (3 runs) | Duration, new (5 runs) |
| --- | --- | --- | --- | --- |
| 21 | 25 | 10 | 0.73 s | 0.30 to 0.31 s |
| 60 | 25 | 10 | 1.33 to 1.35 s | 0.53 s |
| 120 | 25 | 10 | 2.18 to 2.19 s | 0.86 to 0.87 s |

In the full suite, where test files run at the same time, the 120-day trial took 1.57 s.

### The targets of Task 0066

The limits in the test are unchanged: 2 % of lines and 10 % of views. The seeds are fixed, so every run gives the same numbers.

| Days | Clear lines, old | Clear lines, new | Views with one, old | Views with one, new |
| --- | --- | --- | --- | --- |
| 21 | 0.5 % | 0.3 % | 3.9 % | 1.9 % |
| 60 | 0.4 % | 0.5 % | 3.5 % | 5.4 % |
| 120 | 1.4 % | 0.9 % | 9.1 % | 5.3 % |

- **The closest result is further from its limit than before:** 5.4 % of views, against 9.1 %.
- **The 10 draws are not a lucky pick.** They are the first 10 of the old 25. Over 200 draws, the views are at 1.3, 5.6 and 6.1 %, and the lines at 0.2, 0.7 and 0.8 %.
- **The test still catches a loss of the protection over all the lines of a tab.** Without it, the same 10 draws would give 13, 36 and 32 % of views, over the limit at all three lengths.

### The slowest tests

Measured once, with the five unit suites run one after the other and nothing else started. All pass: contracts 523 tests, API 5023 passed and 2 skipped, web 4094, updater 202, release tool 23. The web suite took 48 s, the API suite 20 s and the three others under 1 s each.

**The 15 slowest files** (time spent in their tests, without loading the file)

| | File | Tests | Duration |
| --- | --- | --- | --- |
| 1 | `apps/web/src/app/files.test.tsx` | 127 | 24.7 s |
| 2 | `apps/web/src/app/routes.test.tsx` | 87 | 19.5 s |
| 3 | `apps/web/src/features/learning/learning-vocabulary.test.tsx` | 42 | 12.6 s |
| 4 | `apps/web/src/features/daily-entry/EntryPanel.test.tsx` | 46 | 11.0 s |
| 5 | `apps/web/src/features/learning/learning-videos.test.tsx` | 33 | 10.0 s |
| 6 | `apps/web/src/app/settings-and-profile.test.tsx` | 30 | 8.8 s |
| 7 | `apps/api/src/interface/milestones/milestones.controller.spec.ts` | 18 | 8.3 s |
| 8 | `apps/api/src/interface/files/files.controller.spec.ts` | 61 | 6.7 s |
| 9 | `apps/api/src/interface/score/score.controller.spec.ts` | 24 | 5.8 s |
| 10 | `apps/web/src/features/calendar/calendar-page.test.tsx` | 54 | 5.8 s |
| 11 | `apps/web/src/app/updates.test.tsx` | 13 | 5.5 s |
| 12 | `apps/web/src/features/today/day-list-page.test.tsx` | 35 | 5.1 s |
| 13 | `apps/web/src/features/learning/learning-series.test.tsx` | 22 | 4.8 s |
| 14 | `apps/api/src/interface/files/files-content.spec.ts` | 37 | 4.4 s |
| 15 | `apps/api/src/interface/learning/vocabulary.controller.spec.ts` | 45 | 4.4 s |

**The 15 slowest single tests** (the limit is 5 s)

| | Test | File | Duration |
| --- | --- | --- | --- |
| 1 | the dialog of a new version installs with the Files password, follows the progress through the restart and offers to reload | `apps/web/src/app/updates.test.tsx` | 3.24 s |
| 2 | route "/style-guide" shows every token with its name and value, over its sections | `apps/web/src/app/routes.test.tsx` | 3.04 s |
| 3 | route "/style-guide" shows one section per address, and every earlier section somewhere | `apps/web/src/app/routes.test.tsx` | 2.91 s |
| 4 | the preview demo data is the same for the same day, and moves with the day | `apps/api/scripts/preview/demo/preview-demo-data.spec.ts` | 1.99 s |
| 5 | GET /api/files/content sends the whole file and says that ranges are accepted | `apps/api/src/interface/files/files-content.spec.ts` | 1.61 s |
| 6 | GET /api/files/entries lists the root with the space of the drive | `apps/api/src/interface/files/files.controller.spec.ts` | 1.58 s |
| 7 | random series without any link show a clear line in one view in ten at most, over 120 days | `apps/api/src/domain/statistics/readings-reliability.spec.ts` | 1.57 s |
| 8 | GET /api/files/folders names the folders of the root, without the files | `apps/api/src/interface/files/files-quick-access.controller.spec.ts` | 1.57 s |
| 9 | GET /api/weights answers with every logged weight of the range, oldest first | `apps/api/src/interface/weight/weight.controller.spec.ts` | 1.56 s |
| 10 | GET /api/calendar/calendars lists the calendars, the default one first, then the automatic sources | `apps/api/src/interface/calendars/calendar.controller.spec.ts` | 1.55 s |
| 11 | GET /api/statistics/drivers answers for the sleep score by default, since the start date | `apps/api/src/interface/statistics/statistics-readings.controller.spec.ts` | 1.52 s |
| 12 | GET /api/plans/presets offers the four home tasks with their rhythms | `apps/api/src/interface/plans/plans.controller.spec.ts` | 1.47 s |
| 13 | GET /api/milestones/character starts at level 1 on all fours without any data | `apps/api/src/interface/milestones/milestones.controller.spec.ts` | 1.45 s |
| 14 | GET /api/learning/series/search finds a series by a part of its name, with years and broadcaster | `apps/api/src/interface/learning/series.controller.spec.ts` | 1.43 s |
| 15 | GET /api/learning/videos/preview with a working key previews https://www.youtube.com/watch?v=aB3_dE-9xYz with its duration, from the Data API alone | `apps/api/src/interface/learning/videos.controller.spec.ts` | 1.42 s |

Only the first three take more than 2 s. They are the closest to the 5 s limit on a slower or busy machine.

The ten tests of the API routes in this list are each the first of their file. The second test of the same file takes 0.07 to 0.18 s in nine of them, and 0.91 s in `milestones.controller.spec.ts`. Most of their time is therefore probably the first start of the application, not the test itself.

### Checks

`readings-reliability.spec.ts` passes five times in a row, 9 tests each time. `npm run lint` and `npm run format:check` pass.

### Files

`readings-reliability.spec.ts` (the number of draws, one line), this report, and the correction added verbatim to `docs/specs/0067-language-french-english.md`. I also removed `apps/api/.vitest`, a test result left by the interrupted attempt.
