Task 0064 — Insights: My charts

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list: the sleep phases (what Garmin gives, what LifeOS stores today, what must be added, with sources), the storage of custom charts, the API and contracts, the four chart types and which series each accepts, the editor, ordering, the tab layout at 1920, 1440 and 390 px, every state, tokens, tests and screenshots.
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
- Report 0063 accepted; 0.10.0 is in production. Insights has two tabs, Overview and All series, a start date in Settings, and 19 daily series.
- The project lead wants a tab of his own charts, built once and shown every time: for example "Sleep", one stacked bar per night with deep, light, REM and awake time, and "Weight", a line since the start date.
- The left sidebar is complete; nothing is added to it. Nothing already built is removed.
- Read: report 0063, ADR-0015 (Garmin personal API sync), ADR-0042, the Garmin sync and what it stores for sleep, the statistics domain and series catalogue, the Insights tabs, BoardChart, OverlayChart and the chart tokens, the Settings sections and their dialogs, docs/design, the preview demo data and its Garmin generator.
- Data safety: never write to lifeos; never open or print .env; never query port 4000. The check never reaches Garmin.

Part A — Sleep phases
1. Find, with sources, which sleep phases the Garmin personal API used by LifeOS gives per night (deep, light, REM, awake), and what LifeOS stores today.
2. If light, REM or awake time are missing, store them from the sync, with a migration, in the same place and style as deep sleep. Say whether past nights can be filled from data LifeOS already holds, and how; never call Garmin during the task.
3. The new phases become series of the catalogue, usable in All series and My charts, with units in minutes shown as hours and minutes. They are never tested for links with the other sleep series or Body Battery (linked by construction). The demo generator gains them.

Part B — Storing custom charts
1. Charts are stored on the server: a title, a type, one to four series, a period, and a position. The period is the chart's own: 30, 90 or 365 days, or since the start date.
2. An API to list, create, change, reorder and delete charts, with contracts in packages/contracts. Unknown series or a type that does not accept the chosen series are refused with a clear reason.

Part C — The "My charts" tab
1. A third tab, "My charts", after All series, at its own address under /statistics/insights.
2. Each chart shows its title, its period, its legend with real units, and the day reading on pointer, keyboard and touch, as in All series.
3. The four types:
   - Lines: one line per series, each on its own scale when units differ, as in Overview.
   - Area: filled lines, for one or two series.
   - Bars: one bar per day per series; series of different units are drawn side by side on their own scales or refused, as the plan proposes.
   - Stacked bars: only series that share a unit and add up (for example the sleep phases, or drinks by type if such series exist); the total is readable.
   The plan states, for every type, which combinations are accepted, so that a chart can never be nonsense.
4. An editor in the existing LifeOS dialog style: title, type, series (with the incompatible ones explained, not hidden without a word), period, then Save. Edit and delete from each chart; deleting asks for confirmation inside the page. Reorder with move up and move down, usable by keyboard.
5. Empty tab: a short invitation and two ready-made charts the user can add in one click: "Sleep" (stacked bars of the sleep phases, 30 days) and "Weight" (line since the start date).
6. Layout proposed by the plan (one chart per row, or two per row on wide screens), same LifeOS look as the other tabs: no boxed cards, hairlines between blocks, Onest, colours and sizes from tokens.
7. States: charts with data, a chart whose series have no value in its period, loading without layout jumps, failure with Retry.

ADR to record verbatim

--- BEGIN ADR-0043 ---
# ADR-0043 — User-defined charts

## Status
Accepted.

## Context
Insights shows fixed views of the daily series. The project lead wants charts of his own, built once and shown every time, such as his sleep phases night by night or his weight since he started. Later, other people using LifeOS will want the same freedom.

## Decision
A user-defined chart is stored on the server with a title, a type (lines, area, bars or stacked bars), one to four series of the Insights catalogue, its own period and its position. The API refuses unknown series and combinations a type cannot draw meaningfully. Charts are drawn from the same series and rules as the rest of Insights; nothing is computed or stored beyond their definition. They live in the "My charts" tab of Insights, never in the sidebar.

## Consequences
LifeOS gains one table and a small API. Adding a series to the catalogue makes it available to custom charts at once. Some combinations stay impossible by design, so that every chart remains readable.
--- END ADR-0043 ---

Acceptance criteria (final ones confirmed after the plan)
1. The sleep phases are stored and shown when Garmin gives them, with tests on fixtures; nothing calls Garmin during the task.
2. Charts can be created, changed, reordered and deleted, and survive a reload and a restart.
3. Every refused combination is tested in the API and explained in the editor.
4. Screenshots on the preview demo data: My charts with the two ready-made charts and one of each other type, at 1920 (default and dark), 1440 and 390; the empty tab; the editor at 1920 and 390.
5. No new dependency; colours and sizes from tokens; no request leaves the machine.
6. Build, lint, format:check, test and test:integration pass.

Out of scope
- Drivers, Best days, Aftermath and Progress (Task 0065); charts on Today; sharing or exporting charts; the sidebar; any version change.

Save this spec verbatim in docs/specs/0064-my-charts.md, write the report in docs/reports/0064-my-charts.md, and print the full report at the end.

Correction 1 — Task 0064

Read docs/specs/0064-my-charts.md first; its standing rules apply.

Problem: the CI job fails before any step runs. GitHub's runner cannot pull the PostgreSQL service image from Docker Hub (anonymous pulls are refused: "too many failed login attempts", then "unauthorized: incorrect username or password"). The workflows send no credentials.

Fix:
1. In .github/workflows/ci.yml (and in any other workflow or reusable workflow that starts the same service), pull the same image from the public mirror of Docker official images: public.ecr.aws/docker/library/postgres, keeping the tag 18.6-trixie and the exact same sha256 digest.
2. Before changing anything, check with a local docker pull of public.ecr.aws/docker/library/postgres:18.6-trixie@<digest> that the mirror serves this exact digest. If it does not, stop and report; do not change the digest.
3. Production files (infra/compose.prod.yaml and the Raspberry Pi runbook) stay unchanged.
4. Mention the mirror in docs/operations where the CI is described, in one sentence.

Checks: lint and format:check. Append a "Correction 1" section to docs/reports/0064-my-charts.md and print that section.

Correction 2 — Task 0064

Same problem for the release images: infra/Dockerfile takes its four base images (Node, PostgreSQL, nginx and the Docker CLI) from Docker Hub, and the images job of release.yml would hit the same refusal.

Fix:
1. For each base image of infra/Dockerfile, check with the mirror public.ecr.aws/docker/library/<name> that it serves the exact same tag and digest for linux/amd64 and linux/arm64, as in Correction 1. Change the reference only when both platforms are served with the same digest.
2. If an image is not on that mirror, or not with the same digest, leave it unchanged and report it with the reason.
3. Nothing else changes: same tags, same digests, same build steps. infra/compose.prod.yaml and the runbook stay unchanged.
4. Update the sentence added in docs/operations/releases.md so that it covers the release images too.

Checks: lint and format:check, and one local build of infra/Dockerfile for the platform of this PC. Append a "Correction 2" section to docs/reports/0064-my-charts.md and print that section.
