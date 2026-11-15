# Task 0001 — Repository bootstrap and visual reference

## Mode
Direct implementation. This task creates documentation only: no application code, no package manifest, no dependency.

## Standing rules
1. Never run any git command, never create Git hooks.
2. No comments in code or hand-written config files. Logging and prints are allowed. Code explains itself through naming and structure.
3. Never mention the tools used to produce the code, anywhere in the repository. Never create instruction files addressed to development tools.
4. Implement only what this spec asks. Put extras under "Proposals for later specs".
5. No new dependency unless this spec allows it. Never install system-wide software.
6. If the spec is ambiguous, take the most conservative option and report it. Stop and ask when architecture is affected.
7. Never create or edit ADRs on your own. Significant uncovered choices go under "Deviations".
8. Professional layered architecture as described in docs/architecture.md. A layer only depends on layers below it. Typed code, small modules, intention-revealing names, tests for every public behavior.
9. All visual styling lives in the style layer (design tokens). Components never hardcode colors, fonts or sizes.
10. Build, test and run before reporting. Report real results. UI tasks include desktop and mobile screenshots.

## Context
This is the first task of LifeOS, a personal life-tracking dashboard: daily manual entries (weight, drinks, running, evenings out) and Garmin data (steps, sleep, heart rate), shown as trends, averages and correlations. It runs on a Raspberry Pi 5 on the local network. The product, the repository and all documentation are in English.

The technology stack is not decided yet; it will be the subject of a later task. This task only sets up the repository structure, records the decisions already made, and records the visual reference that every later interface choice must follow.

The project lead has placed the inspiration files in `docs/design/inspiration/`. Do not move, rename, convert or delete them.

## Part A — Repository skeleton
Create:
- `README.md`: one paragraph describing LifeOS (a personal dashboard that tracks daily habits and Garmin data on the local network and shows trends and correlations); a "Status" section stating that the stack, prerequisites and build/test/run commands will be documented once the stack decision is recorded; a "Documentation" section linking to `docs/architecture.md`, `docs/decisions/`, `docs/specs/`, `docs/reports/`, `docs/ideas.md` and `docs/design/visual-reference.md`.
- `docs/architecture.md`: title "LifeOS — architecture"; a "Constraints" section listing: runs on a Raspberry Pi 5 (ARM64 Linux), reachable only from the local network (ADR-0003); Garmin data arrives through manual exports (ADR-0004); English only (ADR-0001). A "Layers" section stating that the layers will be defined with the stack decision, and that a layer may only depend on layers below it. A "Principles" section stating that all visual styling lives in a style layer of design tokens.
- `docs/ideas.md`: title "Ideas backlog", the sentence "Ideas kept for later. Nothing here is a decision; decisions live in docs/decisions/.", then these three entries:
  - Calendar view of daily entries, as a secondary screen.
  - Dark theme, after the light theme is complete.
  - Data entry from a phone.
- Empty folders `docs/specs/`, `docs/reports/`, `docs/decisions/` exist (they will contain this task's files).

## Part B — Visual reference
Create `docs/design/visual-reference.md` with exactly the content between the markers:

--- BEGIN VISUAL REFERENCE ---
# Visual reference

## Primary reference
`inspiration/primary-areas-calendar.png` is the visual model of LifeOS. LifeOS is a life tracker, not a calendar: a calendar view is at most a secondary screen. What the reference defines is the identity: the sidebar with its colored areas, the surfaces, the cards and the restraint.

## Supporting references
- `inspiration/kpi-appointments.png`: KPI cards with a large number and a small delta badge compared with the previous period.
- `inspiration/task-lists.png` and `inspiration/grouped-tasks.png`: list density, counters in the sidebar, pill filters, pale tinted group headers.
- `inspiration/calendar-week.png`: hatched background for empty or unavailable cells.
- `inspiration/kpi-board.png`: KPI strip, thin progress bars, monochrome restraint, pale alert banner.
- `inspiration/life-goals.mp4`: chart style. A thin neutral line with a dashed vertical marker on the current point; neutral bars where the most recent ones are dark; a small segmented period switch; a Light / Dark / System switch.

## Mood
Calm, precise, light. Color carries meaning, never decoration. No gradients, no heavy shadows, no decorative illustrations, no default blue accent.

## Layout
- A narrow sidebar on a light gray surface, separated from the content by a hairline.
- Sidebar groups titled by a small, muted, monospace label. Each row is a small solid colored glyph followed by its label in dark gray. A group may end with a muted "+ Add …" row.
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
Tinted background, a 3 px accent edge on the left, small radius, title in medium weight near black, secondary line in gray, the area glyph in the top right corner, links underlined in the accent color.

## Typography
Section labels use a monospace face with slab-like serifs, small and muted. Everything else uses a neutral neo-grotesque sans serif, medium weight for titles and regular for secondary text. The exact families are not identified yet.

## Icons
Small solid glyphs colored with the area accent; neutral gray line icons for navigation and controls. The exact family is not identified yet.

## Charts and numbers
KPI cards show a large number, a label, and a delta badge against the previous period. Charts follow `life-goals.mp4`: thin lines, neutral bars, emphasis only on the current or most recent value, area colors when a series belongs to an area.

## Themes
Light theme first. A dark theme is planned: every color must be a token so that it can be redefined.

## Language
The interface is in English.

## Open items
Font families, icon family, spacing scale, radii, dark palette. They will be decided in the design system ADR.
--- END VISUAL REFERENCE ---

## Part C — ADRs to record verbatim
Create one file per ADR in `docs/decisions/`, each with exactly the text between its markers.

`docs/decisions/ADR-0001-english-only.md`:
--- BEGIN ADR-0001 ---
# ADR-0001 — English-only product and repository

Status: Accepted

## Context
LifeOS is a personal dashboard built and documented as a professional product, from written specifications and reports.

## Decision
The user interface, code, identifiers, documentation, specifications, ADRs and reports are written in English. Measurements use metric units: kilograms, kilometers, liters. Display formats for dates and times are decided with the design system.

## Consequences
One language to write and maintain. There is no localization layer; adding another language later requires extracting the interface strings.
--- END ADR-0001 ---

`docs/decisions/ADR-0002-repository-workflow.md`:
--- BEGIN ADR-0002 ---
# ADR-0002 — Repository workflow and conventions

Status: Accepted

## Context
LifeOS is built one task at a time from written specifications. The repository must read as the work of a conventional engineering team and be easy to resume after an interruption.

## Decision
The project lead owns every Git and GitHub operation; implementation work never runs Git commands and never creates Git hooks. Each task has a number: its specification is stored in docs/specs/NNNN-kebab-title.md and its report in docs/reports/NNNN-kebab-title.md. Decisions are ADRs in docs/decisions/ADR-NNNN-kebab-title.md, containing only Status, Context, Decision and Consequences; they are dictated in specifications and recorded verbatim. Code and hand-written configuration contain no comments. All visual styling lives in a style layer of design tokens. Ideas not retained go to docs/ideas.md.

## Consequences
Every change can be traced from its specification to its report. No decision is made silently. Work can resume from docs/architecture.md, the last specification and the last report.
--- END ADR-0002 ---

`docs/decisions/ADR-0003-raspberry-pi-local-hosting.md`:
--- BEGIN ADR-0003 ---
# ADR-0003 — Local hosting on a Raspberry Pi 5

Status: Accepted

## Context
LifeOS holds personal health data and is used at home. The project lead owns a Raspberry Pi 5.

## Decision
LifeOS runs on a Raspberry Pi 5 (ARM64, Linux) and is reachable only from the local network. It is never exposed to the internet and uses no cloud service. All data is stored on the device. Data entry happens from a desktop browser; layouts must remain usable on narrow screens, but entry from a phone is not a goal yet.

## Consequences
Every runtime dependency must run on ARM64 Linux with modest resources. Backups and access control are not covered by this decision and will be decided later.
--- END ADR-0003 ---

`docs/decisions/ADR-0004-garmin-manual-export.md`:
--- BEGIN ADR-0004 ---
# ADR-0004 — Garmin data through manual export

Status: Accepted

## Context
The official Garmin APIs are reserved for approved partners. Unofficial libraries sign in with personal credentials and can break without notice.

## Decision
Garmin data enters LifeOS only through files exported manually from Garmin Connect by the project lead and imported into the application. No Garmin credentials are stored and no automated connection to Garmin is made. The export format and the import flow will be decided in a later ADR, once real export files have been examined.

## Consequences
Garmin data is as recent as the last import. Importing the same file twice must not create duplicates. No Garmin credentials are ever stored.
--- END ADR-0004 ---

## Acceptance criteria
- [ ] `README.md`, `docs/architecture.md`, `docs/ideas.md` and `docs/design/visual-reference.md` exist with the content described above.
- [ ] The four ADR files exist and match their text exactly.
- [ ] Every link in `README.md` points to an existing file or folder.
- [ ] The report lists the files found in `docs/design/inspiration/`; if any of the seven names referenced in the visual reference is missing, it is listed under "Open questions" (not created, not replaced).
- [ ] No application code, package manifest, lock file or dependency was created.
- [ ] No instruction file addressed to development tools exists, no Git command was run, and no file mentions the tools used to produce the code.

## Out of scope
Choosing or installing a stack, design tokens, any screen, data model, Garmin import, authentication, backups.

## Final instruction
Save this specification as `docs/specs/0001-repository-bootstrap.md` and your report as `docs/reports/0001-repository-bootstrap.md` (Report 0001 — Repository bootstrap and visual reference: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.

# Task 0001 — Correction 1

## Mode
Direct implementation.

## Standing rules
1. Never run any git command, never create Git hooks.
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

## Context
Report 0001 is not accepted as is. Deviation 1 is rejected: a specification is always saved complete and verbatim, including every dictated text, even when that text also exists in another file. The open question about standing rule 3 is answered by its new wording above, which applies from now on.

## Part A — Specification file
Overwrite docs/specs/0001-repository-bootstrap.md with the complete original text of Task 0001, as received earlier in this session, verbatim, including the full visual reference and the four full ADR texts with their markers. Make exactly two substitutions:
- Standing rule 3 becomes the rule 3 of this correction.
- The last acceptance criterion becomes: "No instruction file addressed to development tools exists, no Git command was run, and no file mentions the tools used to produce the code."
Then append this correction, verbatim and complete, at the end of the same file.

## Part B — Ideas
Add this entry to docs/ideas.md: "A check that verifies the links in all documentation files."

## Part C — Inspiration files
List the files present in docs/design/inspiration/. If any of the seven referenced names is missing, list it under "Open questions". Never create, rename or replace those files.

## Acceptance criteria
- [ ] docs/specs/0001-repository-bootstrap.md contains the full original task with the two substitutions, followed by this correction, with no summary anywhere.
- [ ] docs/ideas.md contains the new entry.
- [ ] Every link in README.md still resolves.
- [ ] No instruction file addressed to development tools exists, no Git command was run, and no file mentions the tools used to produce the code.

## Out of scope
Any other change to README.md, docs/architecture.md, docs/design/visual-reference.md or the ADRs.

## Final instruction
Overwrite docs/reports/0001-repository-bootstrap.md with an updated Report 0001 describing the final state after this correction (same sections: Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.

# Task 0001 — Correction 2

## Mode
Direct implementation.

## Standing rules
1. Never run any git command, never create Git hooks.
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

## Context
Correction 1 is accepted. The project lead has added the inspiration files. This correction gives them their reference names and aligns the visual reference with the actual files. You are explicitly allowed to rename the files listed below; do not modify their content and do not delete any file.

## Part A — Rename the inspiration files
In docs/design/inspiration/, rename exactly:

| Current name | New name |
|---|---|
| Capture d'écran 2026-11-11 182929.png | primary-areas-calendar.png |
| 82eaefa1c58dc2b981701ac51b63fe57.png | primary-areas-calendar-full.png |
| 7cf1772ffe73358b99026672088acacf.png | kpi-appointments.png |
| 632771deee0ecba252a169c016be39f4.png | task-lists.png |
| 92084785949011898329c027448ea7ed.png | calendar-week.png |
| a1185c952a850e00783db73228f525ea.png | grouped-tasks.png |
| a676cb439840e28ebf83a7fa4dc44e6e.jpg | kpi-board.jpg |
| bfc856dccaafefb8e61c42a27ab7a8bd.mp4 | life-goals.mp4 |

If a current name is not found exactly (for example because of accents or spaces in the first one), stop and list the actual file names in the report instead of guessing.

## Part B — Visual reference
In docs/design/visual-reference.md, make exactly two edits:
- Replace `inspiration/kpi-board.png` with `inspiration/kpi-board.jpg`.
- At the end of the "Primary reference" section, add the sentence: "`inspiration/primary-areas-calendar-full.png` shows the same screen at full height, at a lower resolution."

## Acceptance criteria
- [ ] docs/design/inspiration/ contains exactly the eight new names above and no other file.
- [ ] Every file referenced in docs/design/visual-reference.md exists.
- [ ] Only the two edits of Part B were made to docs/design/visual-reference.md.
- [ ] No instruction file addressed to development tools exists, no Git command was run, and no file mentions the tools used to produce the code.

## Out of scope
Any other file change.

## Final instruction
Append this correction, verbatim and complete, at the end of docs/specs/0001-repository-bootstrap.md. Overwrite docs/reports/0001-repository-bootstrap.md with an updated Report 0001 describing the final state (Status / Results / Commands / Changes / Deviations / Proposals for later specs / Open questions). Print the full report at the end.
