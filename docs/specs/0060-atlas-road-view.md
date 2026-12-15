Task 0060 — Atlas "On the road" view

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: the map library and the map tiles (see Part B), the block's layout at 1920, 1440 and 390 px, how the track, stops and week are drawn, loading and every state, tokens, tests and screenshots.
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
- Report 0058 accepted. GET /api/road/day/:date is in production and verified against the project lead's real Dawarich (same day distance to the metre). The 0058 spec calls this view "Task 0059"; it is Task 0060 since the thumbnail took 0059.
- This view exists in the Atlas style only (ADR-0039, ADR-0040). Classic and Source are unchanged. Atlas changes layout only: same fonts, palette and tokens as the rest of LifeOS.
- Read: docs/architecture.md, ADR-0036, ADR-0039, ADR-0040, the Atlas Today frame and its blocks (hero, key figures, weekly targets, day list, rail), the road contract in packages/contracts, the demo road source, the preview environment, the style tokens and the design notes in docs/design/.
- Screenshots and the preview use the demo road source (Christchurch, New Zealand). Never show a real place near the project lead.
- Data safety: never write to lifeos; never open or print .env; never query port 4000.

Part A — The block
1. Place: Atlas Today, main column, full width, directly under Weekly targets. Title "On the road".
2. Ready day:
   - The day's track on a real map, fitted to the track with a margin. Lines in the accent violet. Stops drawn as small markers.
   - Beside the map at 1920 and 1440, under it at 390: the day's distance and time on the road (for example "65.2 km · 1 h 12"), the number of drives, then the stops in order of arrival with arrival and departure times. Named stops show their name. Unnamed stops show their label in a muted style.
   - Under them: the ISO week as seven small bars (Monday to Sunday, today or the shown day highlighted), then the month and the year totals.
3. Empty day: no map. One quiet line "No drive this day" (or "today"), and the week, month and year kept.
4. not_configured: the block is not shown at all.
5. unavailable: the block shows one quiet line saying road data could not be read, with no technical detail.
6. Loading: a calm placeholder with the block's final size, no layout jump.
7. The block follows the day shown by Today's date navigation.

Part B — Map library and tiles
1. The plan compares at least these two families, with sources for every fact (licence, terms of use, usage limits, attribution required, whether a key is needed, size):
   a. Tiles from an outside service that needs no key and allows this use.
   b. Tiles served from the Raspberry Pi itself (for example a single file of the region served by LifeOS), so the browser never asks an outside service for the project lead's area.
   For each: what the outside service can learn about where the project lead drives, offline behaviour, installation and update on the Pi, image size, and how the preview and tests work without reaching an outside service.
2. The map must look like LifeOS: dark and sober in dark mode, light and sober in light mode, roads and labels muted, colours from tokens. Attribution shown as the terms require.
3. One map library may be added; name it with its version and licence. The ADR (number 0041) will be written after the plan and given to you verbatim.

Part C — Thumbnail
The Atlas thumbnail from Task 0059 already shows a mini map; nothing to change unless it no longer matches the block. Report it.

Acceptance criteria (final ones confirmed after the plan)
1. Every state of the block (ready, empty, not_configured, unavailable, loading) is tested and shown in screenshots on the demo source.
2. Screenshots at 1920 (default and dark), 1440 and 390 of a ready day, and at 1920 of an empty day.
3. No real place or coordinate near the project lead anywhere; no request to an outside service during tests.
4. Every colour and size comes from tokens.
5. Build, lint, format:check, test and test:integration pass.

Out of scope
- Classic and Source; writing to Dawarich; privacy-zone masking (LifeOS shows all data, decided); any version change.

Save this spec verbatim in docs/specs/0060-atlas-road-view.md, write the report in docs/reports/0060-atlas-road-view.md, and print the full report at the end.

Plan approved, with these decisions.

1. Tiles and library: a Protomaps region file served by the API from the Raspberry Pi, drawn with MapLibre GL JS 6.22.0 (BSD-3-Clause). MapLibre is the only new runtime dependency. Record ADR-0041 below verbatim.
2. Demo map file: you may run the official Protomaps extraction tool once, from a temporary folder outside the repository, to create the Christchurch file. Keep the extract small: at most 5 MB, the smallest zoom range that still looks right in the screenshots (report it). Commit it with its OpenStreetMap credit, out of every Docker image. Unit tests use a tiny synthetic file built in the tests, not the demo file. The tool is removed after use; report its name, version and source.
3. The map stays still: no zoom, no drag, no scroll capture.
4. Pi region: placeholders only in the runbook (a bounding box and a maximum zoom, with an example far from Belgium). The project lead's real area never appears in the repository.
5. The block may shrink once when a day turns out empty or unavailable.
6. The browser may remember "not configured" (a yes or no, nothing else), but it always re-checks in the background on each visit and shows the block as soon as road data is configured.
7. Durations use the existing LifeOS format: "1 h 12 min".
8. Labels: use Onest only if it works without a new dependency or tool. Otherwise draw the map without text labels and report it; cities are already in the column.
9. Tile route: z, x and y are validated integers within the file's range; the file path never comes from the request; answers carry cache headers suited to a file that rarely changes. Neither the proxy nor the API logs tile addresses (tested for the API, documented and configured for the proxy).
10. Pi mount: /mnt/ssd/lifeos/map, read-only. A missing folder or file never prevents LifeOS from starting; the block then shows the track on a plain background with "Map background not installed".
11. Light theme: the map has its own token group in both themes (ground, water, green, roads, labels, track, markers), so it is sober in light mode too.
12. Thumbnail: unchanged, as proposed.
13. Everything else as planned: layouts at 1920, 1440 and 390, one marker per place, five stops then "Show N more", week bars, whole kilometres for month and year, every state, the screenshots listed (plus one ready day without a map file), the privacy check that blocks and lists any non-local request in the browser run, the phases and the progress file.

--- BEGIN ADR-0041 ---
# ADR-0041 — Map tiles served from the Raspberry Pi

## Status
Accepted.

## Context
The Atlas "On the road" view (ADR-0040) draws the day's drives on a real map. A map background from an outside service would learn, from the tiles requested, where the project lead drives each day. LifeOS runs on a private network and should keep location data inside the home.

## Decision
The map background is a single Protomaps region file stored on the Raspberry Pi, outside the Docker images, mounted read-only on the API. The API serves its tiles to the web app; the browser never requests map data from an outside service. The map is drawn with MapLibre GL JS, styled from LifeOS design tokens in both themes, with the OpenStreetMap attribution visible. The region and the maximum zoom are chosen at installation and never written in the repository. The preview and the screenshots use a small fictional-area file far from the project lead's region; tests use synthetic files. Neither the API nor the proxy logs tile addresses.

## Consequences
LifeOS gains one runtime dependency, MapLibre GL JS, loaded only when a map is shown. The Pi stores one region file, refreshed by hand when a newer map is wanted. The map works offline. Areas outside the installed region have no background, and a missing file only removes the background, never the rest of the view.
--- END ADR-0041 ---

Proceed. Keep docs/reports/0060-progress.md up to date between phases.
