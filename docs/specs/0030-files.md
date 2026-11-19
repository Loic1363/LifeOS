Task 0030 — Files: browse and manage the home network drive

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (file access layer and path safety, the Files lock and its session, endpoints, uploads and large files, previews and thumbnails, trash, search, the Files page, tests).
2. Your questions as a separate numbered list.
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
- Report 0029 (themes, settings, profile) is accepted. One follow-up from it, Part H.
- The project lead keeps his files on a network share hosted by his Raspberry Pi, mapped on his Windows PC as a network drive (about 470 GB, about 60 GB used). He wants a "Files" section in LifeOS to browse and manage it, from the PC now and later from his phone over WireGuard. The share and the Pi must not be reconfigured in any way.
- The share path is set by the project lead in the root .env as FILES_ROOT (a UNC path on Windows such as \\host\share, later a local path on the Pi). Windows already holds the share credentials, so LifeOS never stores or asks for the share password. Never write the real host, share name or any credential in the repository; .env.example gets an empty FILES_ROOT.
- LifeOS has no login. Files must be protected by a password of its own (Part B).
- Allowed new dependency: sharp, in apps/api only, for image thumbnails. No other dependency.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/design/themes.md, docs/decisions/ADR-0010, ADR-0030, docs/reports/0029-themes-and-settings.md, docs/ideas.md, the settings, profile, covers and upload code in apps/api, apps/web and packages/contracts.
- Tests never touch the real share: use a temporary folder as FILES_ROOT. Never read, list or write the project lead's share during this task, not even read-only.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate. Seed the test database with npm run db:seed -- lifeos_test. Never query the project lead's API on port 4000.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test. If Docker Desktop is not running, start it and run npm run db:up.

Part A — File access (ADR-0031)
1. The API reads and writes FILES_ROOT through the platform file system only (no SMB client library). Without FILES_ROOT, or when it cannot be reached, Files shows a clear state ("Files are not set up" or "The drive can't be reached") and nothing else breaks.
2. Path safety is the first concern: every path from the browser is relative to FILES_ROOT, normalised, and refused if it escapes it (.., absolute paths, drive letters, UNC, symlinks or junctions pointing outside, reserved Windows names). Tests cover each case on Windows and POSIX path rules.
3. Operations: list a folder (name, kind, size, modified date), create a folder, upload (several files, drag and drop, large files streamed to disk, progress, never fully in memory; propose a size limit), download (streamed, with range requests for video), rename, move, copy, delete to trash.
4. Name conflicts never overwrite silently: propose the rule (ask, or keep both with a suffix).
5. Hidden and system entries (the trash folder, thumbs.db, desktop.ini, dot files) are not listed by default; propose a "Show hidden" switch.

Part B — The Files lock
1. In Settings, a "Files" section: set the Files password the first time, change it later (the current one is required). Stored as a salted hash using the platform crypto (scrypt), never in clear, in the database.
2. Opening Files asks for the password once. A correct password opens a session held by an httpOnly, SameSite=Strict session cookie: valid until the browser is closed, and at most 7 days on the server side. "Lock now" ends it.
3. Every Files route refuses a request without a valid session. Wrong passwords are slowed down (propose the rule: delay and a lockout after repeated failures).
4. If the password is forgotten, a server-side command resets it (npm run files:reset-password), documented in the README. No reset from the browser.
5. The rest of LifeOS stays without login in this task.

Part C — Previews and thumbnails
1. Previews in a side panel or a full-screen viewer: images (with next and previous), PDF (the browser viewer), video and audio (streamed with range requests), text and code up to a size limit, everything else as an icon with name, size, date and Download.
2. Image thumbnails generated by sharp on first view, cached on the LifeOS side (a cache folder outside the share, configurable, size-limited, never inside FILES_ROOT), invalidated when the file changes. No video thumbnails in this task.
3. Grid view uses thumbnails; list view uses icons by file kind (Solar icons as ADR-0008).

Part D — Trash and search
1. Delete moves the item into a trash folder at the root of the share (propose its name), keeping its original path for "Restore". A Trash view lists items with their original place and date, with "Restore", "Delete permanently" (confirmation in the page) and "Empty trash".
2. Search by file name within the current folder and its subfolders, with a time limit and a cap on results; report how long it takes on a test tree of 20,000 files. No content search and no index in this task.

Part E — The Files page
1. "Files" at the bottom of the sidebar, in its own group above "Others", at /files.
2. Header: breadcrumb from the root, search field, list or grid switch, "New folder", "Upload", and "Lock now". Free space of the drive when available ("407 GB free of 468 GB").
3. Body: list view (name, kind, size, modified) sortable by each column, or grid view with thumbnails. Multiple selection with the keyboard and the pointer; actions on the selection (download one file, move, copy, delete). Drag and drop files from the desktop to upload into the current folder; drag items onto a folder to move them.
4. Follows the active theme and the visual rules of docs/design/visual-reference.md; Solar icons for file kinds; no new visual language.
5. Mobile at 390 px: list view, actions in a bottom sheet, upload from the phone's file picker, previews full screen.

Part F — ADR to record verbatim (headings as ADR-0019)

--- BEGIN ADR-0031 ---
ADR-0031 — Files on the home network drive

Status
Accepted.

Context
The user keeps his files on a network share hosted by his Raspberry Pi and wants to browse and manage them from LifeOS, on his computer and later on his phone over a VPN. LifeOS has no login, and the share must not be reconfigured.

Decision
The API reaches the share through the file system at a root path set in the environment; the operating system holds the share credentials, and LifeOS never stores them. Every path from the browser is relative to that root and refused if it leaves it. The Files section is locked by its own password, stored as a salted scrypt hash, which opens a session cookie valid until the browser closes and at most seven days; wrong passwords are slowed down. Deleting moves items to a trash folder on the share, from which they can be restored. Image thumbnails are generated and cached outside the share. The rest of LifeOS stays without login.

Consequences
Files work the same on Windows today and on the Raspberry Pi later, by changing one path. Anyone on the network can still open LifeOS but not the files. A login for the whole application can later replace the Files lock without changing the file access.
--- END ADR-0031 ---

Part G — Documentation
1. README: FILES_ROOT, the thumbnail cache setting, files:reset-password, and the note that the share credentials stay in the operating system.
2. docs/architecture.md: the Files layers and routes, and the session rule.

Part H — Follow-up from Report 0029
1. In Default Dark, the pixel character keeps a light body on the dark page (light fill, dark outline as in Default), instead of the inverted drawing; badges and chest follow the same rule if it reads better. Show it in the style guide Compare mode.

Acceptance criteria
1. The migration exists as a file and applies cleanly to lifeos_test. lifeos was not modified. The project lead's share was never accessed.
2. Path-escape attempts of every kind are refused, in tests on both path rules.
3. Without a session every Files route answers 401; with the right password the session lasts until the browser closes (session cookie) and at most 7 days; repeated wrong passwords are slowed down; files:reset-password works.
4. On a test FILES_ROOT: list, create, upload (including a file over 1 GB, streamed), download with range requests, rename, move, copy, delete to trash, restore, empty trash and search work, live and in tests.
5. Thumbnails are cached outside FILES_ROOT and refreshed when a file changes; previews work for each kind listed.
6. The Files page works at 1920 × 1080 and at 390 px, in Default and Default Dark.
7. The pixel character keeps a light body in Default Dark.
8. Build, lint, format:check, test and test:integration pass; the report gives real counts.
9. Screenshots in docs/reports/0030-files/: files-locked-1920.png, files-list-1920.png, files-grid-1920.png, files-preview-image-1920.png, files-preview-pdf-1920.png, files-upload-progress-1920.png, files-trash-1920.png, files-search-1920.png, files-dark-1920.png, files-390.png, settings-files-1920.png, character-dark-light-body.png.

Out of scope
- A login for the whole application, user accounts.
- Content search, an index, video thumbnails, sharing links.
- Any change to the share or the Raspberry Pi.
- Backups (next task).

Save this spec verbatim in docs/specs/0030-files.md, write the report in docs/reports/0030-files.md, and print the full report at the end.

Plan 0030 approved, with these answers.

1. Stop it for me: stop only the dev:api process tree on port 4000. Leave dev:web on 5173 running; installing sharp and npm run build are allowed once the API is stopped.
2. Agreed: keep both with a suffix for upload, copy, move and restore; refuse for rename and New folder.
3. 10 GB per file is right.
4. Count failures per device (client address), not globally: the 1 s delay applies to every wrong attempt, and the lockout from the 5th failure in a row (30 s doubling up to 15 min) applies to that device only. A success from a device resets that device.
5. Not acceptable as is. The first Files password can be set in Settings only when the request comes from the machine running the API (loopback address); from any other device Settings says "Set the Files password on the computer running LifeOS, or with npm run files:reset-password". Changing an existing password from any device still requires the current one. Report the check under Deviations and test it.
6. Agreed: files:reset-password asks for the new password twice in the terminal.
7. Agreed: a full-screen viewer only for now. A side preview pane may come with a later task.
8. Part H: you may add a one-cell light rim around the figure in Default Dark if the plain Default drawing reads badly; show both in the report.
9. Agreed: the 1.1 GB upload test goes in test:integration; npm run test stays fast.
10. Agreed: .lifeos-trash.

Also confirmed: the four layers and the domain path rules, the link checks, hidden names and the per-browser "Show hidden", the 5 s limit and the 10 s unreachable window, the files_lock and files_session tables with sessions in the database, scrypt parameters, the session cookie (not Secure while LifeOS is served over HTTP; note it in the README), the routes and the 401 test, the new error codes, no milestones run on Files changes, raw streamed uploads through a part file, inline types with nosniff, the full-screen viewer, sharp 0.35.5 pinned with the WebP thumbnail cache outside FILES_ROOT, the trash with its JSON records, the search limits, /files/<path> routing, the sidebar group, the page states, the selection model, the four new ui components, the Settings section, the Part H palette, and the tests as listed.

Proceed.
