Task 0043 — Source key figures: alcohol figure on two lines

Mode: direct implementation. This is a small fix: stay within the files named below, no exploration beyond them, no cross-browser checks, no full Classic comparison.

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
- In the Source hero of Today, the five key figures share the height of the tallest one. "Alcohol this week" has three lines (value, "1 more than last week", "0 of 5 alcohol-free days") while the four others have two, so those four sit at the top of their cell with much more space below than above, which the hover surface makes visible.
- Read only: features/today/source/ (the key figures part and its tests) and the alcohol key figure builder it uses.

Part A
1. In the Source band only, the alcohol figure has two lines like the others: the value, then one context line.
2. If "1 more than last week · 0 of 5 alcohol-free days" fits on one line in its cell at 1920 px, use it. Otherwise keep only "0 of 5 alcohol-free days". Report which one and the measured widths.
3. Classic keeps its alcohol figure exactly as today.
4. Tests: the Source alcohol figure has one context line in both cases (no alcohol-free day, some alcohol-free days); Classic's alcohol figure is unchanged.

Acceptance criteria
1. All five Source key figures have the same number of lines; space above and below the content is equal in every cell, including when hovered.
2. The band is shorter than 119 px at 1920 x 1080 (report the height).
3. Classic unchanged (its alcohol figure test).
4. Two screenshots of the Source band at 1920 px, Default Dark, one with a figure hovered. One screenshot at 390 px.
5. Build, lint, format:check and test pass; the report gives real counts.

Out of scope
- Anything else in the hero; any change to Classic; any version change.

Save this spec verbatim in docs/specs/0043-alcohol-figure-two-lines.md, write a short report in docs/reports/0043-alcohol-figure-two-lines.md, and print it at the end.
