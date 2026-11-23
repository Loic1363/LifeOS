Task 0031 — Files: explorer layout, one click to open

Mode: plan first. Read the files listed in Context, then present and stop:
1. Your choices as a numbered list (layout and panes, Quick access storage, click and selection model, toolbar and context menu, search scope, status bar, phone layout, tests).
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
- Report 0030 (Files) is accepted. The project lead tried it on his real network drive: it works, and the search is fast enough, so no name index is needed.
- He wants the Files page to look and work like the default Windows file explorer, in the LifeOS visual style and tokens, with nothing added beyond it except the global search: no charts, no dashboard elements.
- Two changes from his use: one click opens a folder or a file (selection goes through a checkbox), and "Files" moves into the "Others" group of the sidebar.
- Answers to Report 0030: badges, chest and coin keep their look in Default Dark; the request timeout and the per-address count are accepted; no multiple selection on a phone is enough.
- Read: docs/architecture.md, docs/design/visual-reference.md, docs/design/themes.md, docs/decisions/ADR-0008, ADR-0030, ADR-0031, docs/reports/0030-files.md and its screenshots, docs/ideas.md, and the Files code in apps/api, apps/web and packages/contracts.
- Never read, list or write the project lead's share; tests and live runs use a temporary FILES_ROOT. Never open or print .env.
- The development database (lifeos) holds the project lead's real data. Never modify it, never run db:seed or db:reset on it. Create migrations as files only; apply them to lifeos_test. The project lead applies them to lifeos himself with npm run db:migrate. Seed the test database with npm run db:seed -- lifeos_test. Never query the project lead's API on port 4000.
- Processes: the project lead stops npm run dev:api before the task. If anything listens on port 4000 when you start, ask before stopping it; when told "Stop it for me", stop only that process tree. Never run npm run build while a process of the project lead listens on port 4000. Run your own instances on API port 4100 and web port 5174 against lifeos_test. If Docker Desktop is not running, start it and run npm run db:up.

Part A — Explorer layout (desktop)
1. Left navigation pane: "Quick access" (folders the user pins and unpins, stored by the API, reorderable), then the folder tree of the drive (expandable, loaded on demand, the current folder highlighted), then "Trash" at the bottom. The pane is resizable and can be hidden.
2. Address bar: Back, Forward and Up buttons, the breadcrumb (each part clickable; clicking the empty part of the bar turns it into an editable path field, Enter to go, Escape to cancel, an invalid path explained), and the search field at the right.
3. Toolbar: New folder, Upload, Cut, Copy, Paste, Rename, Delete, Sort, View (Details or Large icons), Preview pane, Show hidden, Lock now. Actions that do not apply to the current selection are disabled.
4. Main view: "Details" by default (Name, Date modified, Type, Size), columns sortable and resizable, folders first; "Large icons" with thumbnails as the other view. The view, column widths and pane state are remembered per browser.
5. Preview pane on the right, toggled from the toolbar: the selected file's preview (image, PDF, video, audio, text, or icon and details for anything else), with Open and Download. The full-screen viewer of Task 0030 stays.
6. Status bar at the bottom: item count, selection count and total size, free space of the drive.
7. Context menu on right click (and the keyboard menu key) with the toolbar actions that apply, plus "Pin to Quick access" on folders.
8. Cut and paste moves, copy and paste copies, between folders and through Quick access and the tree; the clipboard is shown in the status bar ("2 items to move").

Part B — One click to open, a checkbox to select
1. One click (or tap) on a folder opens it; one click on a file opens its preview (in the preview pane when it is shown, otherwise the full-screen viewer).
2. Each row and each tile has a checkbox at its left (visible on hover, keyboard focus and when anything is selected, always visible on touch devices). Selecting goes through the checkbox. Ctrl+click and Shift+click still select (single and range) on desktop, and the keyboard model of Task 0030 is kept (arrows move the focus, Space toggles the checkbox, Enter opens).
3. A header checkbox selects all.
4. Dragging a selected item still moves it onto a folder, in the main view and onto the tree or Quick access.

Part C — Search
1. The search field searches the whole drive by default, whatever the current folder, with a scope switch "Whole drive / This folder".
2. Keep the limits of Task 0030 (time and number of results), and report the time on the 20,000-file test tree for both scopes.
3. Results show in the main view with an extra "Folder" column; one click on a result opens it (a folder opens, a file opens its preview); "Open folder" in the context menu shows the item in its folder, selected.

Part D — Phone (390 px)
1. No navigation pane and no preview pane: a list, Quick access as a horizontal row of chips above it, the breadcrumb and search on top.
2. One tap opens; the checkbox selects; actions in the bottom sheet of Task 0030.

Part E — Sidebar, style guide and documents
1. "Files" moves into the "Others" group of the sidebar (its own group is removed).
2. The four ui components of Task 0030 (Breadcrumb, BottomSheet, FullScreenViewer, PasswordField) and the new ones of this task get their section in the style guide.
3. In docs/ideas.md: remove both lines "Files on the home network (requires authentication first)"; add under "Later": "Files: recently added and recently deleted views", "Files: folder sizes view", "Files: recognise study folders (projects, construction sites, internships) and surface them", "Files: a name index if search becomes slow on the drive".
4. docs/architecture.md and docs/design/visual-reference.md updated for the explorer layout.

Acceptance criteria
1. The migration for Quick access exists as a file and applies cleanly to lifeos_test. lifeos was not modified. The project lead's share was never accessed.
2. One click opens a folder or a file; selection works through the checkbox, Ctrl+click, Shift+click and the keyboard; select all works.
3. The navigation pane, address bar (with the editable path), toolbar, details and large icons views, preview pane, status bar and context menu work as described; cut, copy and paste work across folders, the tree and Quick access.
4. Quick access pins persist after a reload and on another browser.
5. Search covers the whole drive by default and the current folder on demand; timings reported.
6. The page works at 1920 × 1080 and 390 px, in Default and Default Dark; "Files" sits in "Others".
7. Build, lint, format:check, test and test:integration pass; the report gives real counts.
8. Screenshots in docs/reports/0031-files-explorer/: explorer-1920.png, explorer-preview-pane-1920.png, explorer-large-icons-1920.png, explorer-context-menu-1920.png, explorer-path-edit-1920.png, explorer-search-1920.png, explorer-selection-1920.png, explorer-dark-1920.png, explorer-390.png, explorer-390-quick-access.png, sidebar-others.png.

Out of scope
- A name index, content search, folder downloads as archives, folder uploads.
- Any change to the Files lock, the trash or the file access rules of ADR-0031.

Save this spec verbatim in docs/specs/0031-files-explorer.md, write the report in docs/reports/0031-files-explorer.md, and print the full report at the end.

Plan 0031 approved, with these answers.

1. Confirmed: arrows move the focus only; Space toggles the checkbox; Shift+arrows extend; Enter opens.
2. Yes: a pin follows its folder when it or a parent is renamed or moved through LifeOS. A change made outside LifeOS is not followed; a pinned folder sent to the trash keeps its pin, shown as missing with "Unpin".
3. Agreed: Download stays in the context menu for a file, beside the preview pane and the viewer.
4. Yes: remove the line under "Later" and the whole "### Files" entry under "Confirmed modules" with its heading, then add the four "Files:" lines of Part E 3.
5. Agreed: the preview pane is resizable with the same splitter.
6. Agreed: rename in place on desktop; the phone keeps the name form of Task 0030.

Also confirmed: the explorer as one sheet with independent scrolling panes, GET /api/files/folders for the tree, the expander rule, the remembered preferences, in-place New folder, the page history for Back and Forward, the editable path accepting / and \, files_quick_access with its routes behind the session (50 pins, root excluded), the click and selection model, dragging onto folders, tree nodes and pins, the toolbar layout, the page clipboard with dimmed cut items, the context menus, the trash toolbar, the search scope in the address, the status bar, the phone layout with chips, checkboxes and the bottom bar, "Files" first in "Others", the seven new ui components and the style guide page "Files", the tokens, the tests, and the six phases with the progress file.

Proceed.
