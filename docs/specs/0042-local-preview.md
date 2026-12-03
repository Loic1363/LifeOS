Task 0042 — Local preview launcher with demo data

Mode: direct implementation.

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

Context
- The project lead develops on Windows and wants to see a branch running locally before pushing it, without typing commands. Everything must start from a double-click.
- Today he ran "npm run db:up", "npm run dev" for the API and for the web app by hand: the web app opened on http://localhost:5173 but showed "Couldn't load this day", with many errors in the terminals. Find the likely cause from the code and setup (for example missing migrations or the database not ready) and make the launcher prevent it.
- This is development tooling only. It never ships to the Raspberry Pi, never enters a release image, and does not change the application version.
- His local database "lifeos" holds his own data and "lifeos_test" is used by the integration tests. The preview must use its own database, "lifeos_preview", in the existing local PostgreSQL container, and must never read, write, migrate or drop "lifeos" or "lifeos_test".
- Read: README.md, docs/architecture.md, the root package.json scripts, the local database setup (compose file and Prisma scripts), apps/api and apps/web dev scripts and their environment loading, the Dockerfiles and .dockerignore files.
- Never open or print .env. If a needed setting is missing, the launcher passes it through process environment variables, never by editing .env.
- For your own verification, never stop or disturb processes the project lead may be running; if the standard ports are busy, verify on your own ports as in previous tasks and report it.

Part A — Launcher
1. local.cmd at the repository root, runnable by double-click, delegating to a PowerShell script under tools/local/ (invoked with an execution policy bypass scoped to that process only). The window stays open on any failure so the message can be read.
2. Steps, each announced on one clear line, each failing with a plain-language message that says what to do:
   a. If Docker Desktop is not running, start it from its standard install location and wait until the engine answers (timeout about 2 minutes).
   b. Start the local database container with the existing development setup; wait until it accepts connections.
   c. Create the database lifeos_preview if it does not exist.
   d. Install dependencies only when they are missing or the lockfile changed since the last install.
   e. Apply migrations to lifeos_preview (deploy mode, never create migrations).
   f. If lifeos_preview holds no data, load the demo data (Part B).
   g. If port 5173 or the API port is already in use, say which one and stop.
   h. Start the API and the web app in watch mode in the same window, both pointed at lifeos_preview through environment variables, then open http://localhost:5173 in the default browser once the web app answers.
3. Ctrl+C stops the API and the web app cleanly; the database container keeps running so the next launch is fast.
4. A second launch with everything already set up reaches the open browser in under 30 seconds; report the measured times for a first and a second launch.
5. Garmin synchronisation and any other outbound call stay disabled in the preview.

Part B — Demo data
1. A deterministic generator (fixed seed) producing realistic fictional data for the last 120 days relative to today, enough for every element of Today in both styles to render meaningfully: evolution score history and pillars, rings, weight trending gently down around 100 kg, sleep, steps, runs and gym sessions, drinks with a current alcohol-free stretch, plans with occurrences in every state for today and this week, a next milestone and enough records to fill the Source records column.
2. It writes through the existing application layers or Prisma models, and lives in a development-only location excluded from every production image (verify the Dockerfiles and .dockerignore, and report it).
3. It refuses to run unless the database URL points to localhost and the database name is lifeos_preview.
4. Tests: the generator is deterministic for a given date, the guard refuses any other database, and after loading, the Today endpoints return non-empty data for each element listed above.

Part C — Reset
local-reset.cmd at the repository root: asks for a typed confirmation, drops and recreates lifeos_preview only, reapplies migrations and reloads the demo data. Same guard as Part B.

Part D — Documentation
A short "Local preview" section in README.md: what the two files do, what is needed (Docker Desktop, Node), that the data is fictional and lives in lifeos_preview, and that lifeos and lifeos_test are never touched. Add to docs/ideas.md: importing a Raspberry Pi backup into the preview database as an alternative to demo data; extending the demo data with calendar days when the calendar work starts; a CI status badge at the top of README.md.

Acceptance criteria
1. From a state with Docker Desktop closed and no lifeos_preview database, a double-click on local.cmd ends with Today open in the browser showing demo data in Classic and in Source.
2. Ctrl+C stops the API and the web app and leaves the database running; a second launch is under 30 seconds (measured).
3. local-reset.cmd restores fresh demo data after confirmation and touches only lifeos_preview.
4. lifeos and lifeos_test are untouched (row counts before and after, reported).
5. The demo data and the launcher are absent from every production image (verified).
6. Screenshots of Today with demo data at 1920 and 390 px, Classic and Source.
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Any application or UI change; any version change.
- Importing real data; any connection to the Raspberry Pi.

Save this spec verbatim in docs/specs/0042-local-preview.md, write the report in docs/reports/0042-local-preview.md, and print the full report at the end.
