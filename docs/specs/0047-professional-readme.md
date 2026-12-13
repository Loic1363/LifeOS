Task 0047 — A professional README and a documentation index

Mode: direct implementation. Documentation only.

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
- The repository is about to become public. README.md is far too long. The goal is a short, product-like front page that presents LifeOS as a serious self-hosted application anyone could run, with a documentation index behind it. Do not describe it as a personal or private dashboard.
- LifeOS is designed on purpose for one home: one Raspberry Pi on a private network, with no user accounts (only Files has a password). The README must say so clearly and warn against exposing it to the internet.
- Already present: LICENSE (GPL-3.0), the license fields, docs/credits.md, docs/private-folder.md. The project lead has placed the architecture diagram at docs/images/architecture.svg; do not modify it.
- Read: README.md, the list of files under docs/ (open only what you need to describe or move), .github/workflows/ (workflow file names), package.json scripts, local.cmd and local-reset.cmd, docs/architecture.md (its first lines only).

Part A — Documentation index
1. Create docs/README.md: a short introduction, then grouped links with one line each: Getting started (local preview, development commands), Architecture, Decisions (every ADR by number and title), Operations (Raspberry Pi, releases, GitHub setup), Design (visual reference, design system), Work history (specs, reports, changelog), Credits, Ideas.
2. Every document under docs/ (except docs/private/, which is not in the repository) is reachable from this index in at most two clicks.

Part B — README, in this order, about 100 lines at most
1. Title "LifeOS", then one row of badges on one line (no table): the CI and Release workflows (GitHub's own workflow badges for Loic1363/LifeOS), a static GPL-3.0 badge linking to LICENSE, and static badges for TypeScript, React, NestJS, PostgreSQL, Docker and "Self-hosted · Raspberry Pi", all from img.shields.io in one consistent style. No version badge.
2. A one-line tagline: "Track your health, habits and learning in one self-hosted dashboard."
3. One preview image: Today in Default Dark at 1920 px.
4. A collapsible "More screenshots" block (HTML details element): Today in light, the Learning videos view, the calendar month view, Today on a phone.
5. "Made for one home": three or four lines: one Raspberry Pi on a private network, your data stays on your hardware, no user accounts, never expose it to the internet (use a VPN to reach it from outside).
6. Features: at most eight lines, one per area (health and body, sleep and activity from Garmin, drinks, learning with series, books, YouTube videos and vocabulary, routines and calendar, evolution score, milestones, styles and themes).
7. Architecture: the image docs/images/architecture.svg, then one sentence and a link to docs/architecture.md.
8. Quick start in three steps (requirements in one line; Windows: double-click local.cmd; open the browser), then one short block of the main development commands, then a link to the Raspberry Pi guide.
9. Documentation: a link to docs/README.md and to architecture, Raspberry Pi operations and releases.
10. License and credits: "GPL-3.0. © 2026 Loic1363." linking to LICENSE, and a link to docs/credits.md.
11. Nothing is lost: every section removed from the README is moved, with its content, to an existing or new document under docs/ (for example docs/development.md), linked from the index. List every moved section in the report with its destination.

Part C — Architecture document
1. At the top of docs/architecture.md, under its title, show docs/images/architecture.svg with one line of caption. Change nothing else in that document.

Part D — Images
1. Screenshots in docs/images/, taken on the preview demo data only (lifeos_preview), never on lifeos. No real personal data in any image.
2. Today Default Dark 1920, Today Default 1920, Learning videos 1920, calendar month 1920, Today 390. Use the default style.

Part E — Ideas
Add to docs/ideas.md: a latest-version badge once the repository is public; a copy of the backups outside the Raspberry Pi (network share or cloud); absolute links to the reports in the release notes.

Acceptance criteria
1. README.md follows Part B, about 100 lines or fewer, renders correctly on GitHub (badges on one line, the details block, the diagram).
2. docs/README.md reaches every document under docs/ in at most two clicks; every relative link works (report the count checked).
3. Every removed README section is moved, listed with its destination.
4. Images on demo data only.
5. Build and format:check pass.

Out of scope
- Any application code; rewriting existing documents beyond moving README sections and Part C; making the repository public.

Save this spec verbatim in docs/specs/0047-professional-readme.md, write a short report in docs/reports/0047-professional-readme.md, and print it at the end.
