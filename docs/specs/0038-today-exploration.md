Task 0038 — Today page: content audit and seven design directions (desktop images only)

Mode: direct implementation. This is a design exploration: no change to the application code, the API, the database or the style layer.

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

Exceptions for this task: rule 9 applies to the mockups as far as possible (start from the current tokens, and list any new value a direction needs); rule 10 is limited to desktop images at 1920 × 1080 and full-page 1920 width; no phone images.

Context
- The project lead finds the Today page unclear: too many elements, the same information repeated, no clear hierarchy. He wants the page rethought completely, with a new art direction if needed. The evolution score and its pillars stay; everything else is open.
- Observed problems on the current page: alcohol appears five times (alcohol-free timer, "Alcohol this week" metric, "Alcohol this week" bar, "Alcohol energy", the Drinks day tile); weight four times (metric, "Next milestone", "Weight journey", day tile); running three times; three stacked rows (today's metrics, this week, day tiles) show the same areas from three angles; empty states take large blocks ("No run in these 12 weeks"); the plans card is a small isolated block although it holds what there is to do today; nothing answers "what should I do now".
- Visual reference: the images in docs/design/ (and the project's inspiration images if present there). What they share: one main area per screen; at most a compact strip of three or four key figures with their change; grouped lists with a header and a count per group, state chips and one line per item with its actions; a detail panel on the right instead of showing everything at once; generous space, soft category tints, few borders; they are all light themes.
- Read: docs/design/ (visual reference, previous explorations and their reports), the style guide and tokens, the Today page and every component it uses, the score, plans, drinks, weight, sleep, running and learning features, docs/ideas.md (Today redesign entry), the previous exploration reports to reuse their tooling and folder conventions.
- Use the demo data of the seed for realistic content, plus one quiet-day variant (little logged, nothing due).
- Processes and data: same rules as previous tasks. Never query port 4000, never open or print .env.

Part A — Content audit
1. List every element of the current Today page: what it shows, its data source, how often the user needs it (daily glance, daily action, weekly, rarely), and which other elements repeat the same information.
2. Propose the information architecture of the new page in three questions, in this order: what should I do now (plans due and overdue, logging the day), how am I doing (the score and a few key figures), what needs attention (alerts, records, milestones). For every current element, say where it goes: kept on Today, merged, moved to an area page, or dropped.

Part B — Seven directions
Seven clearly different directions, each a distinct layout and art direction, not seven variations of the same grid. Suggested themes, to adapt or replace with better ones as long as they stay distinct:
1. Focus: a single column, one thing at a time, "Now" first.
2. Agenda: the day as a timeline (sleep, plans, drinks, outings at their hours) with the score and details in a right panel.
3. Task list: grouped sections "To do today", "To watch", "Done", the way the task-list references group items, figures as rows.
4. Bento: a strict grid where each area appears once, sized by importance.
5. Editorial: large typography and short sentences ("You slept 8 h 36. 1.8 kg to the next milestone.").
6. Command center: a strip of four key figures, then a board of columns (to do, in progress, done).
7. Light: the strongest of the six above, redrawn in a light theme close to the references.
Rules for every direction: each piece of information appears once; no empty block larger than its content; plans and logging the day are reachable without scrolling at 1920 × 1080; the score stays visible; the left sidebar and the top bar of the app stay as they are.

Part C — Images
1. For each direction: one image at 1920 × 1080 (what is seen without scrolling) and one full-page image at 1920 width, on the busy demo day; plus one 1920 × 1080 image of the quiet day.
2. A one-page summary image placing the seven directions side by side as thumbnails.
3. Build the mockups as static pages from the current fonts, icons and tokens, rendered with the tooling already used for previous explorations and screenshots. No new dependency.
4. Save everything under docs/design/explorations/06-today-redesign/, following the conventions of the previous explorations.

Part D — Report
For each direction: its idea in two sentences, what it removes or merges compared with today, its strengths and weaknesses, what it would cost to build (new components, new tokens), and your ranking of the seven with reasons. Then the audit table of Part A.

Acceptance criteria
1. The audit lists every current element with its destination.
2. Seven distinct directions, each with its three images, plus the summary image.
3. No piece of information is repeated within a direction; plans and logging are visible without scrolling; the score is kept.
4. No application code, API, database or style-layer file is changed; build, lint and tests still pass.
5. The report contains the comparison and the ranking.

Out of scope
- Implementing any direction (a later task, after the project lead chooses).
- Phone layouts.
- Any connection to the Pi.

Save this spec verbatim in docs/specs/0038-today-exploration.md, write the report in docs/reports/0038-today-exploration.md, and print the full report at the end.
