Task 0049 — Clean the current tree before publication

Mode: direct implementation. Documentation, ignore rules and package metadata only; no application behaviour changes.

Standing rules
1. Never run any git command, never create Git hooks. This includes read-only commands such as git status, git diff or git --version: none at all.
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
- Report 0048 (docs/reports/0048-public-audit.md) is accepted. The repository will be published as a new repository with a rewritten history (a later task). This task cleans the current tree first, so the rewrite starts from a clean state.
- The project lead added a LICENSE file (GNU GPL v3.0) at the root. Do not modify it.
- Decisions of the project lead on the audit: remove the statements that demo figures are real and the real figures quoted from the Pi (B1a, B1b); remove the 0040 reference image from the public tree (B2a: it shows real data); reword personal habits neutrally and keep the details privately (B1d); remove the network description of the Pi (B4a). Rule 11 is waived for the spec and report lines listed below: the project lead approves editing them.
- Read only: docs/reports/0048-public-audit.md, the files it names for the findings below, .gitignore, .dockerignore, the package.json files.

Part A — Private folder
1. Create docs/private/ and ignore it in .gitignore and .dockerignore. Add a short public docs/private-folder.md (not inside the private folder) explaining that docs/private/ holds local-only material (inspiration images, private notes) that is never committed.
2. Move docs/design/inspiration/ (all eight files) to docs/private/inspiration/, and docs/design/references/0040-today-hero-source.png to docs/private/references/.
3. Update every link to the moved files: docs/design/visual-reference.md and any document linking them. A spec or report that names a file in prose may keep the name; a Markdown link or image embed to a moved file becomes plain text "(private inspiration image, not published)". Report every file changed.

Part B — Real figures and personal details
1. docs/specs/0008-demo-data.md line 23 and docs/reports/0015-alcohol-in-drinks.md line 47: reword so they no longer say or show that the figures are the project lead's real ones (for example "built around realistic weight milestones" and "the goals row was read" without its values).
2. docs/specs/0041-source-hero-polish.md line 26 and docs/reports/0041-source-hero-polish.md line 92: replace the real score and pillar figures with a neutral description (for example "the score line as read on the production device").
3. docs/ideas.md lines 32, 36, 39, 58, 59 and docs/specs/0015-alcohol-in-drinks.md line 25: reword neutrally, keeping the product idea and dropping personal details (for example "track a gradual nicotine reduction" instead of the details). Copy the original wording of every changed line into docs/private/notes.md, with its file and line, so nothing is lost.
4. List every changed line in the report (file and line, not the removed values).

Part C — Pi description
1. docs/operations/raspberry-pi.md and docs/specs/0032-production-release.md line 26: remove the list of ports in use, the firewall statement and the VPN statement. Keep everything needed to operate the stack.
2. Replace the share's folder name in docs/operations/raspberry-pi.md and in infra/.env.production.example with a neutral placeholder. Do not change any value the production stack actually reads by default; if a default in code or compose uses that name, leave it and report it.

Part D — Licence and credits
1. Set "license": "GPL-3.0-or-later" in the root package.json and in every workspace package.json.
2. Create docs/credits.md: Solar icons (CC BY 4.0, 480 Design), Onest (OFL-1.1), TVmaze data in the test fixtures (CC BY-SA 4.0), Wiktionary text in the dictionary fixtures (CC BY-SA), each with its source link and what it covers. Add a one-line note in each of those fixture folders pointing to docs/credits.md.
3. If README.md has a credits passage, replace it with a link to docs/credits.md.

Part E — Defensive ignore rules
1. Add to .gitignore: *.sql, *.sql.gz, *.dump, *.db, *.sqlite, *.fit, *.tcx, *.gpx, *.tar.gz, with an exception keeping the Prisma migrations' .sql files tracked. Verify that every currently tracked migration stays tracked (list the count before and after with a file listing, not git).

Part F — Check
1. Run this task's own scan on the working tree for: the masked personal email prefix "hard", the real figures named in Part B (check by location), links to docs/design/inspiration or the 0040 reference image, the share name, "firewall". Report the counts (expected 0 outside docs/private/ and outside this report and spec).
2. Build, lint, format:check and npm run test once at the end.

Acceptance criteria
1. docs/private/ exists, is ignored, holds the moved images and notes; no public link points into it.
2. The lines of Part B and C are reworded; nothing personal is lost (kept in docs/private/notes.md).
3. Licence fields and docs/credits.md in place.
4. Ignore rules added; all migrations still tracked.
5. The scan of Part F finds nothing outside the private folder.
6. Build, lint, format:check and test pass.

Out of scope
- Rewriting history, creating the new repository, changing repository settings, the README redesign (Task 0047, later).

Save this spec verbatim in docs/specs/0049-clean-tree.md, write a short report in docs/reports/0049-clean-tree.md, and print it at the end.

Report 0049 accepted. One short correction before commit. The project lead waives rule 11 for the lines named here.

1. docs/reports/0048-public-audit.md: reword the lines that quote the Raspberry Pi's network state (lines 39, 179, 181, 182, 280, 326 or wherever they now are) and the masked address (lines 35 and 193) into neutral statements, for example "the runbook described the device's network exposure" and "a personal address". Keep the findings, severities and actions readable. Copy the original lines into docs/private/notes.md.
2. docs/ideas.md lines 47 to 49 (the drinks section): reword neutrally, keeping the product idea. Original lines into docs/private/notes.md.
3. .dockerignore: add the same data extensions as .gitignore (*.sql, *.sql.gz, *.dump, *.db, *.sqlite, *.fit, *.tcx, *.gpx, *.tar.gz), keeping the Prisma migrations in the build context. Verify the API build still finds them.
4. apps/updater/src/interface/server.spec.ts: make the tests immune to ports that fetch refuses (retry the listen when the system gives a port fetch blocks, or choose from a safe range). Run the updater suite ten times in a row and report the results.

Verification: only the updater suite and a build while working; npm run test once at the end. Rerun the Part F scan and report the counts (expected 0 outside docs/private/). Append a short "Correction" section to docs/reports/0049-clean-tree.md and print only that section.
