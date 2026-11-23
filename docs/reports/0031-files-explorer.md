# Report 0031 — Files: explorer layout, one click to open

## Status

Complete. The eight acceptance criteria are met on a test folder; nothing was run against your real share, so anything that depends on SMB, on the Raspberry Pi or on a real phone is unverified (Deviations 32). Read these first:

- **Before you start your API.** Run `npm run db:migrate` (migration `20261120190000_files_quick_access`), then `npm run dev:api` and `npm run dev:web`. Nothing else changes in `.env`.
- **`lifeos` was not modified.** Same row counts and same last migration (`20261119200000_files_lock`) at 22:55, 23:21 and 23:23, and no `files_quick_access` table. My first count was taken at 22:55, after Phases 1 to 3, not at the very start; the missing table and the unchanged last migration show the new migration never reached it.
- **Your share was never accessed.** I never opened or printed `.env`. My launcher and the API loaded it for the database credentials, with `FILES_ROOT` forced to a folder of my scratchpad; both test configurations force it to empty.
- **Your processes.** Nothing listened on 4000, 4100, 5173 or 5174 when I started, and nothing listens there now. I started and stopped only my own instances on 4100 and 5174.
- **Four bugs were found by the browser run, not by the tests,** and fixed with a test each: keys ignored after ticking a check box, a column handle that could not be grabbed, Escape not closing a menu, and a Back button that confused two moves (Results, "Bugs found by the live run").
- **One module is too large.** `use-explorer.ts`, which holds the state and the commands of the page, is about 800 lines after a first split (Open questions 1).
- **One slip on a file.** I rewrote one source file with a shell command that used the wrong encoding, then repaired it byte for byte (Deviations 31).

`docs/reports/0031-progress.md` was updated at the end of each of the six phases; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Friday 20 November 2026 between 23:17 and 23:19, after the last code change, with nothing listening on port 4000.

| Command                    | Result                                                                   |
| -------------------------- | ------------------------------------------------------------------------ |
| `npm run build`            | passes                                                                   |
| `npm run lint`             | passes, no error and no warning                                          |
| `npm run format:check`     | passes                                                                   |
| `npm run test`             | contracts 21 files / 320 tests, api 206 / 3304 and 1 skipped, web 133 / 2765 |
| `npm run test:integration` | 24 files / 286 tests                                                     |

The skipped test is the POSIX symbolic link test of Task 0030, which cannot run on Windows.

| Moment                           | contracts | api         | web        | integration |
| -------------------------------- | --------- | ----------- | ---------- | ----------- |
| Start of the task (Report 0030)  | 21 / 307  | 203 / 3254  | 130 / 2581 | 22 / 270    |
| After Phase 1, 22:10             | 21 / 320  | 206 / 3304  | not run    | 24 / 286    |
| After Phase 2, 22:20             | unchanged | unchanged   | 131 / 2634 | unchanged   |
| After Phase 3, 22:55             | unchanged | unchanged   | 133 / 2760 | unchanged   |
| After Phase 5, 23:16             | unchanged | unchanged   | 133 / 2765 | unchanged   |
| End, 23:19                       | 21 / 320  | 206 / 3304  | 133 / 2765 | 24 / 286    |

The web bundle grew from 1,143 kB to 1,204 kB (gzip 339 to 358 kB). No dependency was added.

### Acceptance criteria

| #   | Criterion                                                                                                                                                  | Result                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 1   | Migration as a file, applied cleanly to `lifeos_test`; `lifeos` not modified; share never accessed                                                         | Met. Applied by the integration tests at 22:09; `lifeos_test` ends on that migration.          |
| 2   | One click opens a folder or a file; selection through the check box, Ctrl+click, Shift+click and the keyboard; select all                                  | Met, in tests and live with real mouse and key events.                                         |
| 3   | Navigation pane, address bar with the editable path, toolbar, details and large icons, preview pane, status bar, context menu; cut, copy and paste across folders, the tree and Quick access | Met, in tests and live.                                                                        |
| 4   | Quick access pins persist after a reload and on another browser                                                                                            | Met. Seen after a reload, and in a second browser profile after unlocking there.               |
| 5   | Search covers the whole drive by default and the current folder on demand; timings reported                                                                | Met. Timings below.                                                                            |
| 6   | The page works at 1920 × 1080 and 390 px, in Default and Default Dark; "Files" sits in "Others"                                                            | Met, in headless Edge.                                                                         |
| 7   | Build, lint, format:check, test, test:integration                                                                                                          | Met.                                                                                           |
| 8   | Screenshots                                                                                                                                                | Met: the eleven asked and 15 more, in `docs/reports/0031-files-explorer/`.                     |

### Your six answers, as built

| Answer                                  | What was built                                                                                                                                                                                                          |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Arrows move the focus only           | Arrows, Home and End move the focus and tick nothing. Space ticks the focused item, Shift+arrows extend from it, Ctrl+A ticks all, Escape unticks, Enter opens the focused item whether it is ticked or not.             |
| 2. A pin follows its folder             | `ChangeFiles` tells an observer every rename and move; `ManageQuickAccess` rewrites the pins at or under the old path. A folder sent to the trash keeps its pin; opening it says "This folder doesn't exist" with "Unpin". |
| 3. Download stays in the context menu   | For one file: Open, Download, Cut, Copy, Rename, Delete. Also in the preview pane and the viewer.                                                                                                                        |
| 4. `docs/ideas.md`                      | The line under "Later" and the whole "### Files" entry removed; the four "Files:" lines added under "Later".                                                                                                             |
| 5. The preview pane is resizable        | Same splitter as the navigation pane, 240 to 720 px, 360 px at first, width and shown or hidden kept per browser.                                                                                                        |
| 6. Rename in place on desktop           | The name becomes a field in the row, its stem selected; Enter saves, Escape or a click elsewhere gives up, a refusal is shown under the field. "New folder" is a first row with the same field. The phone keeps the form. |

### Live run

Headless Microsoft Edge 157.0.4341.60 against my own instances: API on 4100 with `lifeos_test`, web on 5174, and a sample drive of 26 files in my scratchpad. Clicks, right clicks, modifiers, keys and the drags of the three kinds of splitters were real input events; drags of files used script-sent drag events with a real `DataTransfer`, as in Task 0030.

**One click, check boxes, keyboard**

| Action                                         | Observed                                                                                           |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| One click on a folder                          | `/files/Photos`, nothing ticked                                                                    |
| One click on a file, preview pane hidden       | Full-screen viewer, `?preview=house-front.jpg`; Escape closes it                                   |
| Check box of a row                             | Hidden at rest (opacity 0), shown on hover; once one is ticked every box shows; the address stays  |
| Shift on a check box, then "Select all"        | The range of three, then all eight and "8 selected"; again, none                                   |
| Ctrl+click twice, then Shift+click             | Two ticked without opening, then the range                                                         |
| Two arrows, Space, Enter on another row        | The focus moves and nothing is ticked; Space ticks the focused row; Enter opens the focused folder |
| The menu key on the focused row                | "Actions for Documents" opens with the focus inside; Escape puts the focus back on the row         |
| A touch device at 1280 px (emulated)           | Every check box visible at rest                                                                    |

**Navigation pane and Quick access**

| Action                                          | Observed                                                                                    |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------- |
| "Pin to Quick access" in the menu of a folder   | Listed at once; three pins still there after a reload, in their order                       |
| A second browser profile                        | Locked at first; after the password, the same three pins                                    |
| Expand "Photos" in the tree                     | Its two folders appear; "Garden", which holds none, loses its arrow once expanded           |
| Click on a tree folder                          | `/files/Photos/Garden`, marked as current                                                   |
| Rename a pinned folder ("Documents" to "Papers") | The pin reads "Papers" in the page and on the server, and opens `/files/Papers`             |
| "Move down", then "Move up" on a pin            | The order changes in the page and on the server, then comes back                            |
| A pinned folder sent to the trash               | The pin stays; opening it says "This folder doesn't exist"; "Unpin" removes it              |
| Drag the splitter by 80 px; "Navigation pane" in View | 328 px, then hidden; both still so after a reload                                      |
| "Trash" at the bottom of the pane               | `/files?view=trash`; only View, "Empty trash" and "Lock now" are enabled; Restore works     |

**Address bar**

| Action                                          | Observed                                                                                 |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Back, Forward, Up, Up                           | Back and Forward disabled before any move; then Documents, Insurance, Documents, the root, where Up is disabled |
| A click on the empty part, `Photos\2026-08 Lisbon`, Enter | `/files/Photos/2026-08 Lisbon`                                                 |
| `Photos/Nowhere`, Enter                         | "No folder at “Photos/Nowhere”" under the field, the address unchanged                   |
| `Documents/Lease 2026.pdf`, Enter               | `/files/Documents` with that file ticked and focused                                     |
| The browser's own Back button, then Forward     | The page follows: its Forward button becomes enabled and leads back                      |

**Toolbar, clipboard, menus**

| Action                                                    | Observed                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Tick two pictures, Cut                                    | "2 selected · 112 KB" and "2 items to move" in the status bar, both rows dimmed                   |
| Open "Documents" by its pin, Paste                        | Both pictures there; the clipboard is empty again                                                |
| Ctrl+C on a ticked file, Paste in the menu of a tree folder and of a pin | Copied into both folders; "1 item to copy" stays                                  |
| Drag the selection onto a tree folder; drag a file onto a pin | Moved into each                                                                              |
| Rename from the toolbar, then with F2                     | The field holds the name with "Notes" selected and the focus; Enter renames                      |
| "New folder" with a name that is taken                    | "A file or folder named “Insurance” already exists here" under the field; Escape removes the row |
| Right click on the empty part of the folder               | New folder, Upload, Paste (disabled), the four sorts, the two directions, the two views          |
| Upload through the toolbar; drop of a file from the desktop | "2 files uploaded", then the dropped file, all three in the folder                              |
| "Lock now"                                                | The lock screen; entries, pins and folder names all answer 401 without a session                 |

**Views and preview pane**

| Action                                   | Observed                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| "Preview pane", then a click on a picture | The picture in the pane, no viewer, `?preview=` in the address; "Open" shows the viewer   |
| A PDF, a text, a sound, an archive        | An embedded PDF, the text, a player, an icon with "Download"                              |
| Drag the splitter of the pane by 140 px   | 500 px, stored                                                                            |
| View, "Large icons"                       | Six tiles with thumbnails; a tile's check box ticks it                                    |
| Drag the handle of the Name column        | 420 to 300 px, still 300 px after a reload                                                |
| A folder of 60 files, scrolled by 900 px  | Only the main view scrolls: the page stays at 0, the header and the status bar stay put   |

**Search**, from `/files/Photos` with the text "to"

| Action                             | Observed                                                                                                    |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Typing                             | `/files/Photos?q=to`; seven results from the whole drive, with a "Folder" column; "Whole drive" is switched on |
| "This folder"                      | `?q=to&scope=folder`; three results, all under Photos                                                       |
| One click on a file result         | The viewer on `todo.txt` of another folder; after Escape the results are still shown                        |
| "Open folder" on a result          | `/files/Photos/2026-08 Lisbon` with `belem-tower.jpg` ticked and focused, the search field empty            |
| Back; one click on a folder result | The results again, the text back in the field; then `/files/Photos`                                         |
| A text that matches nothing        | "Nothing named like “zebra crossing” on the drive"                                                          |

**Phone, 390 × 844, with touch emulation.** No horizontal overflow; no tree, toolbar or preview pane. Up and the breadcrumb, the search with a "more" button, three chips, eight rows with their check box, then "8 items · 208 GB free of 930 GB". A tap on a chip opens its folder and marks the chip; a tap on a folder opens it. Two ticks show "2 selected", "Actions" and "Clear"; the sheet offers Move, Copy and Delete. The sheet of a folder offers Rename, Move, Copy, "Pin to Quick access" and Delete; the pin appears as a fourth chip. The "more" sheet holds New folder, Upload, the four sorts, "Show hidden items", Trash and "Lock now". The search shows the scope switch and seven results; a tap on a result opens the viewer.

**Default Dark** at 1920 and 390: the theme is on the page, and the selection, the copy in the status bar, the preview pane and a context menu are legible.

No console error was logged in any run.

### Search timings

20,000 empty files in 500 folders on the local disk of this PC, five runs each, time measured on the server.

| Scope                                 | Text         | Results                | Time          |
| ------------------------------------- | ------------ | ---------------------- | ------------- |
| Whole drive                           | a rare name  | 4                      | 349 to 376 ms |
| Whole drive                           | no such name | 0                      | 336 to 358 ms |
| Whole drive                           | a common name | 200, cut by the cap   | 333 to 363 ms |
| This folder, the tree itself          | a rare name  | 4                      | 331 to 346 ms |
| This folder, 200 files in 4 folders   | a common name | 200, cut by the cap   | 132 to 135 ms |
| This folder, 200 files in 4 folders   | a rare name  | 0                      | 3 to 4 ms     |

The limits of Task 0030 are unchanged: 5 seconds and 200 results. The whole drive costs what the whole tree cost in Report 0030 (0.57 to 0.64 s then, on the same machine with another load). The folder names of a folder of 100 folders, which is what the tree asks for, answer in 3 ms. Your share will be slower; I could not measure it.

### Bugs found by the live run

| Bug                                                                                                           | Fix                                                                                                          |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| After a tick, the focus stayed in the check box and the table ignored every key (Ctrl+C, Delete, arrows)       | Keys from a check box are handled, Space is left to the box, and the focus moves to the row                  |
| A column handle could not be dragged: its single pixel was under the next header cell                          | The handle sits 4 px inside its own cell                                                                     |
| After a click on a disabled menu action, Escape no longer closed the menu                                      | The menu listens on the document and keeps its focus on a press inside                                       |
| Opening the folder one came from was taken for Back, so Back was disabled after "Up" out of a search           | The page records its own moves (open, back, forward) and only matches by place for the browser's own buttons |
| Text typed in the search field could be overwritten when an earlier search of the same field arrived late      | The field ignores the searches it sent itself; found by a test that failed under load                        |

Also corrected after looking at the page: digits were spaced apart in the date column and the status bar (tabular figures), which Onest makes conspicuous on the digit 1.

### Screenshots

In `docs/reports/0031-files-explorer/`, headless Microsoft Edge 157, device scale 1.

| File                                                                 | Content                                                                 |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `explorer-1920.png`                                                  | The root with three pins, the tree, Details and the status bar          |
| `explorer-preview-pane-1920.png`                                     | A picture in the preview pane, its row marked                           |
| `explorer-large-icons-1920.png`                                      | Large icons with thumbnails, one tile ticked                            |
| `explorer-context-menu-1920.png`                                     | The menu of a folder                                                    |
| `explorer-path-edit-1920.png`, `explorer-path-refused-1920.png`      | The path being typed; a refused path explained                          |
| `explorer-search-1920.png`, `explorer-search-this-folder-1920.png`   | Results on the whole drive with the Folder column; in this folder       |
| `explorer-selection-1920.png`                                        | Two items ticked and cut, "2 items to move"                             |
| `explorer-dark-1920.png`, `explorer-dark-context-menu-1920.png`      | Default Dark with a selection, a copy and the preview pane; a menu      |
| `explorer-390.png`, `explorer-390-quick-access.png`                  | The phone list with the chips; a pinned folder opened from its chip     |
| `sidebar-others.png`                                                 | "Files" first in "Others"                                               |
| `explorer-390-selection.png`, `explorer-390-selection-sheet.png`     | Two rows ticked with the bottom bar; the sheet of the selection         |
| `explorer-390-more-sheet.png`, `explorer-390-search.png`, `explorer-390-dark.png` | The "more" sheet; a search on the phone; Default Dark on the phone |
| `explorer-trash-1920.png`, `explorer-pin-gone-1920.png`              | The trash in the explorer; a pinned folder that is gone, with "Unpin"   |
| `explorer-no-navigation-pane-1920.png`, `explorer-long-folder-1920.png` | The pane hidden; a long folder scrolled under its header              |
| `explorer-upload-1920.png`, `explorer-second-browser-1920.png`, `explorer-touch-1280.png` | After an upload and a drop; the pins in a second browser; check boxes on a touch device |

### What was built

| Part                 | Content                                                                                                                                                                                                                                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A, layout            | One sheet that fills the page: address bar, toolbar, navigation pane, main view, preview pane, status bar; each pane scrolls alone. Seven new ui components: `Checkbox`, `ContextMenu`, `Toolbar`, `TreeView`, `PaneSplitter`, `PathBar`, `StatusBar`.                                                                         |
| A, Quick access      | Table `files_quick_access`; `domain/files/quick-access`; `ManageQuickAccess`; `GET`, `POST /api/files/quick-access`, `PUT /api/files/quick-access/order`, `DELETE /api/files/quick-access/:id`, all behind the Files session; 50 pins, the root refused.                                                                    |
| A, tree              | `GET /api/files/folders` reads the folder names of a folder without the details of its files.                                                                                                                                                                                                                               |
| B, click and select  | `entries-interaction`, `selection`, `entries-view`: one click opens, the check box, Ctrl+click and Shift+click select, the keyboard as answered.                                                                                                                                                                            |
| C, search            | `?scope=folder` in the address; the existing search route is unchanged and receives the root or the current folder.                                                                                                                                                                                                         |
| D, phone             | `PhoneHeader` with the chips, `PhoneList` with check boxes, the bottom bar, `ItemSheet` for one item or the selection, `PhoneMoreSheet`.                                                                                                                                                                                     |
| E, sidebar and guide | "Files" first in "Others"; style guide page "Files" at `/style-guide/files` with the eleven components.                                                                                                                                                                                                                     |
| E, documents         | `docs/ideas.md`, `docs/architecture.md` (the Files section, the new routes, a table of the rules of the explorer), `docs/design/visual-reference.md` (section "Files explorer"), and `README.md`.                                                                                                                           |

## Deviations

**The database and the API**

1. **A table about the drive.** `docs/architecture.md` said nothing about the files was stored. `files_quick_access` stores the paths of pinned folders, as the spec asks. No ADR was written; the sentence in the architecture document is replaced.
2. **One pin per folder, whatever the case,** by a unique index on `md5(lower(path))`, written by hand in the migration because a path of 4,096 characters is too long for a plain index. Prisma does not know this index.
3. **Pinning a folder twice answers the list unchanged,** with 200. A 51st pin answers 409 "Quick access holds 50 folders at most". The four routes answer the whole list.
4. **Following a rename or a move.** A failure to rewrite the pins is logged and never fails the rename, which has already happened on the drive. A pin that arrives where another pin already points is dropped. A restore from the trash under another name ("Photos (2)") is not followed.
5. **`db:seed` leaves the pins alone,** as it leaves the three other Files tables; the integration tests empty them.
6. **The tree names no link.** A junction that stays inside the drive is listed in the main view but not in the tree, because the tree route reads names only and does not resolve links.
7. **A folder shows its arrow until it is expanded once,** as approved; nothing asks the drive in advance.

**Click, selection and keyboard**

8. **The toolbar acts on ticked items only.** Delete, F2, Ctrl+X and Ctrl+C act on what is ticked, or on the focused item when nothing is.
9. **A right click on an item that is not ticked acts on that item alone** and leaves the ticks as they are; on a ticked item it acts on the whole selection.
10. **After a tick the focus goes to the row,** so that the keyboard works at once.
11. **The file shown in the preview pane is marked** by an ink edge at the left of its row; it is not ticked.
12. **The preview pane shows the opened file, otherwise the single ticked file,** otherwise "Select a file to preview".

**Clipboard and dragging**

13. **The clipboard belongs to the page.** It is not the Windows clipboard, it is lost on a reload, and Ctrl+X, Ctrl+C and Ctrl+V only work while the focus is in the main view.
14. **Paste is disabled where it would do nothing or harm:** a cut pasted into the folder the items are already in, and a folder into itself or below. A copy into the same folder is allowed and keeps both.
15. **A dragged item already in the target folder is left alone,** without a request.
16. **Desktop files can no longer be dropped on search results,** since there is no current folder to receive them; in Task 0030 they went to the folder behind the results.

**Address bar and search**

17. **The path field shows the path without "Files"** (`Photos/2026`), empty at the root. A click elsewhere gives up, like Escape.
18. **The page history is lost on a reload,** and does not count previews.
19. **`?preview=` holds a name in a folder and a path among search results,** so that a result of another folder can be previewed without leaving the results.
20. **The scope goes back to "Whole drive" when the search text is emptied.** The sort is not remembered, as in Task 0030; the open folders of the tree are not remembered either.

**Views**

21. **The "Type" column keeps the kind labels of Task 0030** ("Image", "PDF"), not Windows wordings such as "JPG File".
22. **The "Folder" column cannot be sorted.** Column widths go from 64 to 1,760 px.
23. **Two headings in the navigation pane:** "Quick access", and "Drive" above the tree, which the spec does not name. An empty Quick access says "Right-click a folder to pin it here".
24. **No Rename in the menu of a tree folder,** because the name field lives in the main view. The drive itself offers Open and Paste only.
25. **In the trash the toolbar keeps View, "Empty trash" and "Lock now";** the trash itself is unchanged.
26. **Rename in place gives up on a click elsewhere;** Windows would save.

**Phone**

27. **Each row keeps its "…" button beside the check box.** Pins are reordered on desktop only. There is no clipboard and no context menu on a phone; Move and Copy use the panel of Task 0030.
28. **The other actions are in a "more" sheet** opened beside the search: New folder, Upload, the sorts, "Show hidden items", Trash, "Lock now".

**Documents and the style guide**

29. **`README.md` was edited** although the spec does not list it: two sentences had become untrue (the scope of the search, where a preview opens), and the route table lacked the new routes.
30. **The four new lines of `docs/ideas.md` end with a full stop,** like every other line of that file. `Breadcrumb` gained a size for the address bar. The navigation pane is a landmark named "Navigation pane", the breadcrumb keeps "Folders".

**The task itself**

31. **My own slips.**
    - I replaced an icon name in `FilesSection.tsx` with a shell command that rewrote the file in the wrong encoding. I repaired it with a script that reverses the conversion byte for byte, checked the accented characters, and edited files only through the editor afterwards.
    - The first run of the rewritten page tests had 31 failures out of 119. Most were mistakes in the tests; they also led to three small changes (a name for the navigation landmark, for the column headers and for the tiles).
    - The read-only count of `lifeos` was first taken at 22:55, not before Phase 1.
    - The search scope and the phone layout were written during Phase 3, with the container they share; Phase 4 was their check in a browser.
    - The container reached 1,417 lines before I split it, late, in Phase 5.
32. **Not verified:**
    - anything on your share, over SMB, or on the Raspberry Pi; how fast the folder names answer there;
    - a real phone, a real touch screen and WireGuard: the phone and the touch device were emulated in Edge;
    - any browser but Edge 157;
    - a drag of files with a real mouse (script-sent drag events), and the reorder of pins by drag (tests only; the reorder from the menu was run live);
    - a video in the preview pane: the sample drive has none, and the pane uses the same component as the viewer;
    - "Show more" beyond 500 entries together with "Open folder";
    - the lockout, the 7-day expiry and the 1 GB upload of Task 0030, not run again.

## Open questions

1. **`use-explorer.ts` is about 800 lines.** It is one hook that holds the state of the page and its commands. I split the container into nine modules but stopped there to keep the tests green. Shall I split it further in a short task (previews, clipboard, path and search each in a hook of their own)?
2. **Rename in place gives up on a click elsewhere.** Windows saves the name in that case. Keep giving up, which never renames by accident, or save?
3. **Keyboard shortcuts work in the main view only.** Should Ctrl+V also paste into the folder focused in the tree?
4. **The "Type" column** keeps "Image", "PDF", "Document". Do you want Windows-like wordings built from the extension ("JPG image")?
5. **Desktop files dropped on search results are refused.** Acceptable, or should they go to the folder shown in the address bar as before?

## Proposals for later specs

1. Rename and New folder from the tree; drag onto "Trash" to delete.
2. Remember the sort and the open folders of the tree per browser.
3. Reorder pins on the phone; a long press for the item sheet.
4. Back and Forward with the mouse buttons and Alt+Left, Alt+Right; a type-ahead that jumps to a name.
5. Follow a pin when its folder is restored from the trash under another name.
6. A marker on a pin whose folder is gone, without opening it.
7. Carried over from Report 0030: folder downloads as archives, folder uploads, smaller renditions of pictures, video thumbnails, a "Replace" choice on a name conflict, HTTPS with a `Secure` cookie, separate bundles per page (the bundle is now 1,204 kB).

## Files

| Area                | Files                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Documents           | `docs/specs/0031-files-explorer.md`, `docs/architecture.md`, `docs/design/visual-reference.md`, `docs/ideas.md`, `README.md`, this report and its 26 screenshots                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Contracts           | `src/files/files.ts` and its spec, `src/index.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| API, database       | `prisma/migrations/20261120190000_files_quick_access/migration.sql`, `prisma/schema.prisma`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| API, domain         | `domain/files/quick-access.ts` and its spec                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| API, application    | `application/files/entry-moves.ts`, `quick-access-repository.ts`, `manage-quick-access.ts`, `change-files.ts`, `browse-files.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| API, infrastructure | `infrastructure/database/prisma-quick-access-repository.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| API, interface      | `interface/files/files-quick-access.controller.ts`, `files.controller.ts`, `files-response.ts`, `files.module.ts`, `validation/contract-pipes.ts`, `repository/repository.module.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| API, tests          | New: `domain/files/quick-access.spec.ts`, `infrastructure/files/quick-access-of-a-drive.spec.ts`, `interface/files/files-quick-access.controller.spec.ts`, `infrastructure/database/prisma-quick-access-repository.integration.spec.ts`, `files-quick-access-migration.integration.spec.ts`, `test/fake-quick-access-repository.ts`. Edited: `browsing-a-drive.spec.ts`, `changing-a-drive.spec.ts`, `files-session.spec.ts`, `files-contracts-agreement.spec.ts`, `test/start-test-api.ts`, `test/files-test-api.ts`, `test/integration/test-database.ts`                                                                   |
| Web, style          | `tokens/scale.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Web, ui             | New: `Checkbox/*`, `ContextMenu/*`, `Toolbar/*`, `TreeView/*` (with `tree-rows.ts`), `PaneSplitter/*`, `PathBar/*`, `StatusBar/*`, `explorer-controls.test.tsx`. Edited: `Breadcrumb/*`, `index.ts`                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Web, data           | `endpoints/files-endpoints.ts`, `queries/files-queries.ts`, `queries/query-keys.ts`, `index.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Web, features       | In `features/files`, new: `DesktopExplorer.tsx`, `PhoneExplorer.tsx`, `ExplorerEntries.tsx`, `ExplorerOverlays.tsx`, `AddressBar.tsx`, `SearchBox.tsx`, `ExplorerToolbar.tsx`, `NavigationPane.tsx`, `PreviewPane.tsx`, `InlineNameField.tsx`, `FilesProblem.tsx`, `PhoneHeader.tsx`, `PhoneList.tsx`, `PhoneMoreSheet.tsx`, `entries-view.ts`, `use-explorer.ts`, `use-page-moves.ts`, `use-name-editing.ts`, `use-transfer.ts`, `use-pins.ts`, `use-view-preferences.ts`, `explorer-menu-actions.ts`, `entry-menus.ts`, `item-actions.ts`, `available-actions.ts`, `clipboard.ts`, `page-history.ts`, `path-entry.ts`, `folder-tree.ts`, `status-summary.ts`. Edited: `FilesBrowser.tsx`, `FilesPage.tsx`, `FileTable.tsx`, `FileGrid.tsx`, `FileViewer.tsx`, `ItemSheet.tsx`, `files-location.ts`, `selection.ts`, `entries-interaction.ts`, `view-preferences.ts`, `files.module.css`. Deleted: `FilesToolbar.tsx`, `SelectionBar.tsx`. In `features/style-guide`: `FilesSection.tsx` (new), `guide-sections.tsx`, `style-guide.module.css` |
| Web, app            | `FilesRoute.tsx`, `paths.ts`, `AppLayout.tsx`, `AppSidebar.tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Web, tests          | New: `features/files/explorer-models.test.ts`, `features/files/SearchBox.test.tsx`. Rewritten: `app/files.test.tsx`. Edited: `features/files/selection.test.ts`, `features/files/files-models.test.ts`, `app/routes.test.tsx`, `app/style-guide-themes.test.tsx`, `test/fake-files-api.ts`                                                                                                                                                                                                                                                                                                                                  |

No dependency was added.
