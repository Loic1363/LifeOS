Task 0036 — Plans: recurring commitments in the calendar, home upkeep, goals with progress

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (data model, recurrence and tolerance rules, occurrence states and automatic validation, calendar integration, score and Health split, coins and streaks, fresh start inventory, the Plans page and its statistics, the Today card, presets, API and contracts, tests).
2. Your questions as a separate numbered list.
3. For the Plans page and the Today card, two or three layout options described precisely enough to choose from, each justified against docs/design/ and the current pages.
Do not write any file before the plan is approved. A missing or unexpected prerequisite never stops the task: report it and continue.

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
- Report 0035 and its follow-ups are accepted. Version 0.2.2 runs on the Raspberry Pi; instants are stored in UTC and the updater rolls back cleanly after a failed migration. This task becomes version 0.3.0, installed from the interface.
- The project lead wants to plan recurring commitments and see them in the calendar: home tasks (tidy the room about every 1.5 weeks, vacuum every 2 to 3 weeks, clean, change the sheets monthly), gym sessions ("every Tuesday 19:00 to 20:00, this routine"), runs ("Saturday, 8 km"), reading and series goals ("100 pages a week", "2 books a month", "5 episodes a week") with a progress percentage. Weight, sleep and steps are not planned.
- Decisions taken with the project lead:
  1. One dedicated Plans page in the sidebar gathers every plan, its creation and editing, and rich statistics.
  2. Occurrence states: planned, done, declined (an honest skip), postponed (moved to another day), missed (its window passed with no action). Declining and postponing are both offered.
  3. Automatic validation: a run synced from Garmin validates a running occurrence when it meets the plan's target; a gym session saved in LifeOS that day validates a gym occurrence; reading and series goals progress from the pages and episodes already logged. Home tasks are confirmed by hand. Any automatic state can be corrected by hand.
  4. Plans are personal goals: the score keeps rewarding the activity itself and does not change because a plan exists, except home upkeep, which becomes a sixth Health component.
  5. Health keeps 400 points: sleep 70, alcohol 70, weight 65, running 65, gym 65, home upkeep 65. Home upkeep is full when every home task is up to date and decreases with each missed occurrence; a declined occurrence costs half of a missed one.
  6. Coins for each occurrence done on time and for each period goal reached; a streak per plan.
  7. A "Today's plans" card on the Today page: what is planned today and what is overdue, fitted cleanly into the existing layout. The full redesign of Today is a later task (already in docs/ideas.md).
- Read: README.md, docs/architecture.md, every ADR (score, Health and gym, learning, calendars, milestones and coins, fresh start, instants in UTC), the calendar domain and its sources, the gym, learning, running and Garmin code, the score and milestones domain, config/achievements.json and config/missions.json, the fresh start inventory (fresh-start-tables.ts), the Today page, docs/design/ and the style guide, docs/ideas.md.
- Processes and data: same rules as Tasks 0032 to 0035. Never touch the PC's lifeos database except read-only; work on lifeos_test and scratch databases. Never query port 4000, never open or print .env.

Part A — Plans and occurrences (ADR-0035)
1. A plan has a category (home, gym, running, reading, series), a name, an optional link (a gym routine, a series, a book), and one of two shapes:
   - scheduled: occurrences on chosen weekdays with an optional time window ("Tuesday 19:00–20:00"), or every N days or weeks with a tolerance window ("every 10 days, give or take 3"), or monthly; the next date of a flexible plan counts from the day the last occurrence was really done;
   - period goal: an amount per week or per month (pages, episodes, books, runs, kilometres) with its progress percentage.
2. Times of day are local wall times, like calendar events; dates are calendar days. No new instant column unless the plan justifies it, and then classified for the UTC rules of Task 0035.
3. Occurrences move through the states of decision 2; a past occurrence with no action becomes missed at the end of its window. Postponing moves one occurrence without changing the plan. Editing or pausing a plan never rewrites the history of past occurrences.
4. Presets for the home tasks above, editable.

Part B — Calendar
1. Plans become a calendar source that each calendar can include or not, like the existing sources.
2. Each state is visible: done with a mark, declined darker and struck through, missed flagged, postponed shown at its new date. Done, decline and postpone are available from the occurrence in the calendar.

Part C — Score, coins, streaks
1. Home upkeep is the sixth Health component with the split of decision 5; every other score rule is unchanged. Record it in ADR-0035.
2. Coins and streaks as decision 6, through the existing coins and milestones engine; nothing is granted retroactively for days before the tracking start date. Add a few plan achievements to config/achievements.json in its format (for example a home task kept on time several times in a row).
3. The fresh start inventory classifies every new table: plan definitions are kept; occurrence history and plan rewards follow the categories the plan proposes.

Part D — The Plans page
1. List of plans by category with their next occurrence and current streak; creation and editing in a clear flow with presets; pause and delete with confirmation.
2. Statistics: success rate, decline rate and missed rate per plan and overall, the weekdays where plans are kept best, streaks, progress of period goals, and charts over the last weeks, following the chart style of the area pages.
3. Desktop and phone screenshots of every state, including empty, a plan due today, an overdue one, declined and postponed occurrences, and the statistics.

Part E — The Today card
"Today's plans": the occurrences of today and the overdue ones with their quick actions, fitted into the existing Today layout without crowding it. Present options in the plan.

Part F — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0035 ---
ADR-0035 — Plans and home upkeep

Status
Accepted. Amends the Health split of ADR-0025 and extends the calendars of ADR-0020 with a new source.

Context
The user wants to plan recurring commitments (home tasks, gym sessions, runs, reading and series goals), see them in the calendar, and track whether he keeps them, while the score keeps rewarding the activity itself.

Decision
A plan is either scheduled (fixed weekdays with an optional time window, every N days or weeks with a tolerance window counted from the last time it was done, or monthly) or a period goal (an amount per week or month). Its occurrences are planned, done, declined, postponed or missed. Runs synced from Garmin, gym sessions saved in LifeOS and logged pages and episodes validate or advance plans automatically; home tasks are confirmed by hand; any automatic state can be corrected. Plans appear in the calendar as a source each calendar can include. Plans are personal goals and do not change the score, except home upkeep, which becomes a sixth Health component: Health keeps 400 points, split sleep 70, alcohol 70, weight 65, running 65, gym 65 and home upkeep 65. Home upkeep is full when every home task is up to date; a missed occurrence lowers it and a declined one lowers it by half as much. Occurrences done on time and period goals reached earn coins, and each plan has a streak.

Consequences
The calendar shows what is planned and what was kept. Planning never inflates the score by itself, while keeping the home in order now counts in Health. The Health split changes for every installation from the version that brings it.
--- END ADR-0035 ---

Acceptance criteria
1. Every recurrence shape produces the right occurrences, including tolerance windows counted from the last done date, months of different lengths, and changes of plan that leave history untouched.
2. Automatic validation works from a synced run, a saved gym session and logged pages and episodes; manual corrections win.
3. The calendar shows plans as a source with every state; done, decline and postpone work from it.
4. Health uses the new split; home upkeep follows decision 5; every other score test is unchanged.
5. Coins, streaks and the new achievements are granted once, never before the tracking start date.
6. The fresh start inventory test passes with the new tables classified.
7. The Plans page, its statistics and the Today card follow the design system, appear in the style guide in both themes, and are shown on desktop and phone in every listed state.
8. On a local production stack, 0.3.0 built from this code is installed from 0.2.2 through the interface, its migration applied, then plans are created and used from the interface.
9. Build, lint, format:check, test and test:integration pass; the report gives real counts.

Out of scope
- Reminders and notifications, plans as score targets, a bedtime plan, the full Today redesign (all in docs/ideas.md).
- Any connection to the Pi.

Save this spec verbatim in docs/specs/0036-plans.md, write the report in docs/reports/0036-plans.md, and print the full report at the end.

Plan approved, with the choices and answers below.

Layout
- Plans page: option B, SectionTabs "Plans" and "Statistics", as you describe it.
- Today card: option B, its own section between the sheet and "This week", as you describe it.
- Creation and editing: the SidePanel with the rule read back in a sentence, as you describe it.

Answers
1. Home upkeep: proportional, as in your choice 5.
2. With no settled home occurrence (no home plan, or plans with nothing settled yet), home upkeep is 0 and shown as "not tracked yet". It only rises when home occurrences are settled, so creating a plan never raises the score by itself.
3. Yes: a late done leaves the missed one missed, fulfils the next occurrence early and re-anchors.
4. Yes: a postponed occurrence done in time earns its coins and continues the streak; it can be postponed again within the same limit.
5. A decline freezes the streak: it neither breaks it nor counts in it. A miss breaks it.
6. Delete archives the plan: it leaves the list, the calendar and future occurrences, but its history stays in the statistics and in Health. The confirmation says so. An archived plan can be restored from a short "Archived" list at the bottom of the Plans view. Pause stays as it is.
7. Colours: as proposed, with home in a neutral token. Add the home colour as a named token so a theme can change it later.
8. Yes: a ninth achievement category "Plans", with its line in the asset contract.
9. Yes: 5, 15 and 40 coins.
10. Yes: the sixth fresh start category "Plans history".
11. Period goals: one all-day item on the last day of the period with its percentage, as proposed.
12. Gym: any session that day validates it, as proposed.

Prerequisites
- Accepted: the weight headline and alcohol sub-points scaled to the new maxima, and score tests updated only for the new expected numbers, with no rule or intent changed. List every test whose expected numbers changed in the report.
- The presets as proposed, including "Clean: every 14 days ± 3".

Proceed with the phases, updating the progress file after each one.

Report 0036 is accepted. Apply these follow-ups in the same task, so they ship in 0.3.0, add a "Follow-ups" section to docs/reports/0036-plans.md, and print it at the end. The standing rules apply.

Answers to the open questions
1. Keep the prorated first period.
2. "Done" is offered for an occurrence on its own day, when it is overdue, or within its tolerance window (a flexible home task done a little early). A fixed-weekday occurrence in the future cannot be done early: postpone it, then mark it done. Tests for each case.
3. Keep the linked book or series rule as built.

Corrections
A. Week view of the calendar: plans must stay visible. Fold the plan items of a day into one compact all-day line ("Plans · 3", with the state marks) that opens the day, so that the existing limit of all-day lanes never hides them. Desktop and phone screenshots of a busy week.
B. The goal label of the shared bar chart must never be drawn over a bar that passes the goal, everywhere the chart is used ("Running · 12 weeks" on Today included). Screenshot of that chart with a week above its goal.
C. Add to docs/ideas.md under "Later": presets for gym, running and reading plans; plan statistics on the Health page; correcting a past occurrence from the statistics.

Run build, lint, format:check, test and test:integration, and give the real counts.
