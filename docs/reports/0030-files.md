# Report 0030 — Files: browse and manage the home network drive

## Status

Complete. The nine acceptance criteria are met on a test folder; nothing was run against your real share, so everything that depends on SMB, on the Raspberry Pi or on a real phone is unverified (list under Deviations 30). Nine things to read first:

- **Before you start your API.** Run `npm run db:migrate` (migration `20261119200000_files_lock`), set `FILES_ROOT` in `.env`, then start `npm run dev:api` and `npm run dev:web`. The web server must be restarted too: its proxy now forwards the address of the device.
- **Set the Files password on this PC.** As you asked, the first password is only accepted from the machine that runs the API. From another device Settings shows the sentence you wrote.
- **`lifeos` was not modified.** Same row counts and same last migration (`20261118210000_settings_and_profile`) at 19:33 and at 20:21, and none of the three new tables.
- **Your share was never accessed.** I never opened or printed `.env`. My launcher and the API loaded it for the database credentials, as the API always does, with `FILES_ROOT` forced to a folder of my scratchpad. Both test configurations force `FILES_ROOT` to empty, and a test checks it.
- **Your processes.** `dev:api` was listening on 4000 when I started; I stopped only its tree at 18:58, on your answer. `dev:web` was listening on 5173 then; at 20:16 nothing listened there any more and I had not touched it. Nothing listens on 4000, 4100, 5173 or 5174 now.
- **The API side was written by a parallel agent of this session, under my instructions.** I read its path rules, its device rule, its lock and its file store, ran both of its suites myself, and exercised every route live.
- **Part H.** The plain Default drawing reads badly on the dark page: the black hair and the outline disappear. I used the rim you allowed. Badges, chest and coin stay as they were; both versions are in the screenshots (Open questions 1).
- **One rule you should know about.** The API trusts `X-Forwarded-For` only when the connection comes from the machine itself. A proxy on that machine that does not send the header makes every device look local (Deviations 2).
- **The session was interrupted once**, between 20:04 and 20:16. The progress file was up to date except for Phases 4 and 5, which I wrote into it at 20:16 from the logs. One command was run twice because of it (Deviations 29).

`docs/reports/0030-progress.md` was updated after Phase 1, after Phase 3 and at 20:16 for Phases 2, 4 and 5 together, not at the end of each phase; it is folded into this report and deleted.

## Results

### Checks

Run from the repository root on Thursday 19 November 2026 between 20:18 and 20:21, after the last code change, with nothing listening on port 4000.

| Command | Result |
| --- | --- |
| `npm run build` | passes |
| `npm run lint` | passes, no error and no warning |
| `npm run format:check` | passes |
| `npm run test` | contracts 21 files / 307 tests, api 203 / 3254 and 1 skipped, web 130 / 2581 |
| `npm run test:integration` | 22 files / 270 tests |

The skipped test is the POSIX symbolic link test, which cannot run on Windows; the junction tests ran.

| Moment | contracts | api | web | integration |
| --- | --- | --- | --- | --- |
| Start of the task (Report 0029) | 20 / 282 | 182 / 2552 | 123 / 2432 | 19 / 245 |
| After Phase 1, 19:01 | 21 / 307 | not run | not run | not run |
| After Phase 3, 19:27 | 21 / 307 | not run | 130 / 2571 | not run |
| After Phase 2, 19:46 (my run) | 21 / 307 | 203 / 3254 | 130 / 2579 | 22 / 270 |
| End, 20:21 | 21 / 307 | 203 / 3254 | 130 / 2581 | 22 / 270 |

The web bundle grew from 1,074 kB to 1,143 kB (gzip 319 to 339 kB). The first lint run of the final checks found five faults in two of my test files; I rewrote those lines and ran everything again.

### Acceptance criteria

| # | Criterion | Result |
| --- | --- | --- |
| 1 | Migration as a file, applied cleanly to `lifeos_test`; `lifeos` not modified; share never accessed | Met. Applied by the integration tests and by `db:seed -- lifeos_test`. |
| 2 | Path-escape attempts of every kind refused, in tests on both path rules | Met. Also live: 14 attempts, 14 answers 400. |
| 3 | 401 without a session; session cookie, 7 days at most; wrong passwords slowed down; `files:reset-password` works | Met, in tests and live. |
| 4 | List, create, upload (over 1 GB, streamed), download with ranges, rename, move, copy, trash, restore, empty trash, search: live and in tests | Met. |
| 5 | Thumbnails cached outside `FILES_ROOT` and refreshed when a file changes; previews for each kind | Met. Video was tested with WebM only (Deviations 30). |
| 6 | Files page at 1920 × 1080 and 390 px, in Default and Default Dark | Met, in headless Edge. |
| 7 | The pixel character keeps a light body in Default Dark | Met, with a rim of one cell. |
| 8 | Build, lint, format:check, test, test:integration | Met. |
| 9 | Screenshots | Met: the twelve asked and 25 more, in `docs/reports/0030-files/`. |

### What you asked me to propose

| Subject | What was built |
| --- | --- |
| Upload limit | 10 GB per file, checked in the browser before sending, from `Content-Length` and while streaming; a file larger than the free space is refused |
| Name conflicts | Upload, copy, move and restore keep both (`report (2).pdf`); rename and New folder are refused with a message |
| Hidden entries | By name: dot files, `Thumbs.db`, `desktop.ini`, `$RECYCLE.BIN`, `System Volume Information`; a "Show hidden" switch kept per browser; the trash folder is never listed |
| Wrong passwords | 1 s before the answer; from the 5th failure in a row the device waits 30 s, then twice as long each time, 15 min at most; counted per client address |
| Trash folder | `.lifeos-trash` at the root of the drive |
| Search | Name contains the text, without case or accents; 5 s and 200 results at most |
| Text preview | 1 MB at most |
| Thumbnail cache | `.cache/files-thumbnails` in the repository (ignored), 500 MB, oldest removed first |

### Live run

Headless Microsoft Edge 157 and `curl` against my own instances: API on 4100 with `lifeos_test`, web on 5174, and a sample drive of 25 files in my scratchpad.

**The lock**

- Without a session `GET /api/files/entries` answers 401, and the page shows "Files are locked".
- First password: accepted through Settings on this machine. A direct connection through the LAN address of the PC got `firstPasswordAllowed: false` and 403. Through the development proxy with a forged `X-Forwarded-For: 10.0.0.9`, the request was still seen as local, which shows the proxy adds its own entry last.
- In Settings a short password and two different passwords were held back without a request; a wrong current password was refused.
- The cookie as the browser stores it: `lifeos_files_session`, httpOnly, SameSite Strict, session cookie, not secure, path `/api`. `document.cookie` is empty.
- "Lock now" removed the cookie and the next request answered 401, while a second session opened elsewhere kept working.
- `npm run files:reset-password` on `lifeos_test`, with piped input: two different passwords and a short one were refused with exit code 1; a valid one replaced the hash, took the sessions from 6 to 0, and the old password then answered 401, the new one 200.
- The lockout itself I did not replay in the browser; the agent's smoke run got 429 with `Retry-After` after five failures from one address while another address got in, and the tests cover the sequence 30, 60, 120 … 900 s.

**Operations, through the page**

| Operation | Observed |
| --- | --- |
| New folder | Created on the drive; "Photos" refused: "A file or folder named “Photos” already exists here" |
| Rename | `Shopping list.txt` became `Groceries.txt` |
| Copy to the same folder | Both kept: `Groceries (2).txt` |
| Move through the panel | File in `Holiday plans`, gone from the root |
| Delete of 3 selected items | Three items under `.lifeos-trash/items`; the page never lists that folder |
| Trash | Name, original place, date; "Restore" put the file back; "Delete permanently" asked "Delete “Empty folder” for good?"; "Empty trash" left 0 items |
| Show hidden | `.hidden-notes`, `desktop.ini` and `Thumbs.db` appear, and go again |
| Drop of a desktop file | Uploaded into the current folder |
| Drag of an item onto a folder | Moved there |

The two drag tests used real `DataTransfer` objects in Edge but events sent by script, not a mouse.

**Download and ranges**, on a WebM of 87,776 bytes

| Request | Answer |
| --- | --- |
| Whole file | 200, `video/webm`, `Accept-Ranges: bytes`, `inline`, `nosniff` |
| `Range: bytes=100-299` | 206, `bytes 100-299/87776`, 200 bytes |
| `Range: bytes=-50` | 206, `bytes 87726-87775/87776` |
| Range beyond the end | 416, `bytes */87776` |
| `If-Range` that no longer matches | 200, whole file |
| `download=true` | `attachment` |
| An HTML file | `application/octet-stream`, `attachment`: it cannot run in LifeOS |

**Upload of 1,180,696,576 bytes** through the page, throttled to 45 MB/s so that the progress could be seen: 29.0 s, stored size equal to the source, no part file left. The working set of the API was 216 MB idle, 256 MB at its highest and 229 MB after, over 42 samples. In the integration test the same size takes 1.6 s and memory grows by 61 MB at most. A second upload of the same name was stored as `big-archive (2).bin`.

**Thumbnails.** WebP, 320 × 213, 1,328 bytes; the second request came from the cache with the same bytes (cache files 7, 8, 8). After I replaced the picture the thumbnail was 192 × 320 and a ninth cache file appeared. The cache folder is outside the drive; a text file answers 404.

**Search on 20,000 files** in 500 folders, on the local disk of this PC:

| Search | Results | Time on the server |
| --- | --- | --- |
| A rare name, whole tree | 4 | 0.57 to 0.64 s |
| A name that does not exist, whole tree | 0 | 0.59 s |
| A common name | 200, cut by the cap | 0.62 s |
| A folder of 200 files | 200 | 0.22 s |

Your share will be slower: every folder is a round trip to the Pi. I could not measure it.

**States.** Without `FILES_ROOT` the page says "Files are not set up". With a folder that does not exist it says "The drive can't be reached", and the next request answers 503 in 8 ms. In both cases `/api/health` and the day routes answered 200.

**Phone, 390 × 844.** No horizontal overflow, list only, a "more" button per row opening a sheet with Download, Rename, Move, Copy and Delete, the preview covering the whole screen, and an upload from the file picker stored on the drive.

### Part H

| Version | What is seen |
| --- | --- |
| Plain Default drawing on the dark page | The body is light, but the black hair and the outline merge into the page; the head looks cut |
| With a rim of one cell | The whole silhouette reads; kept |
| Badges, chest and coin, light fill | Legible, but a locked badge then looks like an unlocked one |
| Badges, chest and coin, as before | Kept |

The character has its own palette in the theme (`color.pixelFigure`), equal to the pixel palette in Default and to Default's in Default Dark, and a third theme variant, `figureRim`. Scenes stay dark behind the light character. The rim follows corners, so a cell that only touches the figure by a corner is part of it.

### Screenshots

In `docs/reports/0030-files/`, headless Microsoft Edge 157, device scale 1.

| File | Content |
| --- | --- |
| `files-locked-1920.png` | The lock screen |
| `files-list-1920.png`, `files-selection-1920.png`, `files-move-1920.png` | The list, one item selected with its actions, the "Move to" panel |
| `files-grid-1920.png` | The grid with thumbnails |
| `files-preview-image-1920.png`, `-pdf-`, `-video-`, `-audio-`, `-text-`, `-other-` | One preview per kind |
| `files-upload-progress-1920.png`, `files-upload-done-1920.png` | "Uploading 1 of 2", 429 MB of 1.1 GB, then the end |
| `files-trash-1920.png`, `files-trash-confirm-1920.png` | The trash and the question before a permanent deletion |
| `files-search-1920.png` | Seven results with their place |
| `files-dark-1920.png`, `files-dark-grid-1920.png`, `files-dark-preview-text-1920.png` | Default Dark |
| `files-390.png`, `files-390-sheet.png`, `files-390-preview.png`, `files-390-trash.png`, `files-390-upload.png`, `files-390-dark.png`, `files-390-sheet-dark.png` | The phone layout |
| `files-not-set-up-1920.png`, `files-unreachable-1920.png` | The two states of Part A |
| `settings-files-1920.png`, `settings-files-first-password-1920.png` | The Settings section, with and without a password |
| `character-dark-light-body.png` | The style guide in Compare mode, Default beside Default Dark |
| `character-dark-plain-drawing.png`, `character-dark-with-rim.png` | The Character page without and with the rim |
| `badges-dark-kept.png`, `badges-dark-light-alternative.png`, `chest-dark-kept.png`, `chest-dark-light-alternative.png` | Badges and chest, as kept and with the light fill |

### What was built

| Part | Content |
| --- | --- |
| A, file access | `domain/files` (path rules, names, kinds, conflict names, ranges), `application/files` (`BrowseFiles`, `ChangeFiles`, `ManageTrash`, `GetThumbnail`), `infrastructure/files/node-file-store`, the only code that touches the drive. Every path is parsed, joined to the root, checked again, then its real path is compared with the real path of the root. |
| B, the lock | Tables `files_lock`, `files_session`, `files_lock_failure`; `FilesLock`; scrypt N=32768, r=8, p=1; the guard on every `/api/files` route; `npm run files:reset-password`; the "Files" section of Settings. |
| C, previews and thumbnails | `FullScreenViewer` and `FileViewer`; sharp 0.35.5 (exact version, `apps/api` only), WebP 320 px, two at a time, cache keyed by path, size and modification time. |
| D, trash and search | `.lifeos-trash/items/<id>/content/<name>` beside `record.json`; a walk of the tree with a time limit and a cap. |
| E, the page | `/files/<folder>`, `?q=`, `?preview=`, `?view=trash`; list, grid, selection with keyboard and pointer, the five actions, drag and drop both ways, the upload panel; "Files" in its own sidebar group above "Others". |
| F, ADR | `docs/decisions/ADR-0031-files-on-the-home-network-drive.md`, the text of the spec under the headings of ADR-0019. |
| G, documents | README: "Files" with the variables, the lock, the command and the routes. `docs/architecture.md`: the Files section, the routes and the session rule. |
| H | `color.pixelFigure`, `figureRim`, the canvas and the plan of the drawings; `docs/design/themes.md`, `visual-reference.md`, `character-assets.md`. |

## Deviations

**Security and the lock**

1. **First password from the server only.** Your answer 5, built as asked. `PUT /api/files-lock/password` without an existing password answers 403 `local_only` unless the device is loopback; `GET /api/files-lock` carries `firstPasswordAllowed` so that Settings shows the sentence without trying. Tested in the domain, over HTTP and live.
2. **The address of a device.** It is the address of the connection. When that address is loopback and `X-Forwarded-For` is present, it is the last entry of that header. A remote device cannot forge it: connected directly, its header is ignored; through the proxy, the proxy writes last. The weakness: a proxy on the server that does not send the header makes every device local. `apps/web/vite.config.ts` now sets `xfwd`; the README says any other proxy must do the same. An address that does not look like one becomes `unknown`, never loopback.
3. **Lock routes under `/api/files-lock`**, so that every route under `/api/files` needs a session, with a test that reads the routes from the router.
4. **Three tables, not two.** Counting per device needed `files_lock_failure`.
5. **Eight new error codes, not seven:** `local_only` was added for answer 5.
6. **Cookie path `/api`,** so that the lock routes and the Files routes both receive it. It goes with every API request of the browser; nothing else reads it.
7. **The request timeout of the HTTP server is lifted** (`requestTimeout = 0`, in `configureApp`), for the whole server: the default of 5 minutes would cut a long upload. `headersTimeout` is unchanged.
8. **The lockout starts before the 1 s pause,** so the first waiting time shown is 29 s.
9. **The password is normalised (NFKC) before hashing,** in the API and in the reset command, so that the same password typed on two keyboards gives the same bytes.
10. **Changing the password ends every session,** the one of the browser that changed it included.

**File access**

11. **Names that break the path rules are not listed,** because they could not be opened. It only concerns files created outside Windows, such as `a:b.txt`.
12. **Hidden entries are found by name only.** The Windows "hidden" attribute is not read.
13. **Rename.** The new name of a file is reserved exclusively before the move. A folder is checked then renamed under a lock inside the API, so a narrow race with someone writing to the share from Explorer at the same instant remains.
14. **Copy.** Links inside a copied folder are skipped. A copy that fails half way leaves what was already copied.
15. **A refusal by the drive** (`EACCES`, `EPERM`, `EBUSY`, `EROFS`) answers 409 "The drive refused this change".
16. **The 5 s limit applies to each metadata call.** Streaming, copying and deleting a folder are not limited.
17. **Uploads go through a part file** in `.lifeos-trash/uploads`; part files older than 24 h are removed when an upload starts and when the trash is emptied.
18. **Thumbnails.** None above 64 MB, none for SVG or HEIC, which show an icon. The viewer shows the original picture, not a smaller rendition.
19. **`db:seed` leaves the three Files tables alone;** the integration tests empty them.

**The page**

20. **One file at a time,** in the order added, each cancellable. A file above 10 GB is refused in the browser, because the server closes the connection on an early refusal and browsers show that as a network error.
21. **A dropped folder is refused** with a sentence; the files dropped with it are uploaded.
22. **No multiple selection on a phone:** each row has its sheet.
23. **A folder of more than 500 entries** shows 500 and a "Show more" button.
24. **Search results follow the chosen view,** list or grid, and name their folder. A search that finds exactly 200 names is reported as cut.
25. **Text is shown as plain text,** Markdown and HTML source included, never rendered.
26. **Default gained custom properties:** `--size-file-tile`, `--size-file-thumbnail`, `--size-upload-panel` and the fourteen `--color-pixel-figure-*`. Its existing values are unchanged, which a test checks.
27. **The four new ui components are not in the style guide** (Proposals 6).

**The task itself**

28. **The parallel agent placed the tests that need a real folder in `infrastructure/files`,** because lint forbids application code from importing infrastructure.
29. **My own slips.**
    - After the interruption I started the operations script again although it had already run; it created one folder on my scratch drive and rewrote `files-list-1920.png`, which is still a valid list.
    - Five lint faults in my test files reached the final checks.
    - The reward chest of a freshly seeded database covered my first Settings screenshot; I marked those gains as shown in `lifeos_test` and took it again.
30. **Not verified:**
    - anything on your share, over SMB, or on the Raspberry Pi; the link check uses the JavaScript `realpath`, untested on a network drive;
    - the free space of a network drive (my figures are those of this PC's disk);
    - a real phone, WireGuard, and any browser but Edge 157; a PDF inside the page on a phone browser;
    - MP4, MKV and HEIC files: the video tested was a WebM recorded in the browser;
    - the cookie disappearing when the browser closes (I checked that it is a session cookie); a browser set to reopen its tabs may keep it, within the 7 days of the server;
    - the lockout in the browser, the 7-day expiry live, and an upload interrupted over a real network (tests);
    - the hidden prompt of `files:reset-password` on a real terminal (piped input only);
    - a drag with a real mouse;
    - Default pixel for pixel against Report 0029: the data was seeded again, so I rely on the tests of the custom properties and of the canvas.

## Open questions

1. **Badges, chest and coin in Default Dark** keep the light outline on a dark fill. Look at `badges-dark-light-alternative.png`: do you want the light fill there too?
2. **`docs/ideas.md`** still lists "Files on the home network (requires authentication first)" twice. The spec did not ask me to edit it; shall I remove both lines?
3. **The request timeout** is lifted for every route. Acceptable on your network, or should uploads get their own server setting later?
4. **Counting failures per address** means all devices behind one proxy without the header share one count, and a device that changes address starts again. Acceptable?
5. **On a phone there is no multiple selection.** Enough for now?

## Proposals for later specs

1. Download of a folder or of several files as one archive.
2. Upload of whole folders, and resumable uploads for the phone.
3. Smaller renditions of pictures for the viewer on a phone, and video thumbnails.
4. The side preview pane you mentioned.
5. A "Replace" choice on a name conflict, and a trash that empties itself after a number of days.
6. The four new ui components in the style guide.
7. HTTPS in front of LifeOS, then `Secure` on the cookie; a login for the whole application can replace the Files lock.
8. A sort and a filter in the Trash view.
9. Separate bundles per page: the bundle is now 1,143 kB (carried over).

## Files

| Area | Files |
| --- | --- |
| Documents | `docs/specs/0030-files.md`, `docs/decisions/ADR-0031-files-on-the-home-network-drive.md`, `docs/architecture.md`, `docs/design/themes.md`, `docs/design/visual-reference.md`, `docs/design/character-assets.md`, `README.md`, this report and its 37 screenshots |
| Configuration | `.env.example` (`FILES_ROOT` empty, `FILES_CACHE_PATH`, `FILES_CACHE_MAX_MB`), `.gitignore` and `.prettierignore` (`.cache/`), `package.json` (`files:reset-password`), `package-lock.json`, `apps/api/package.json` (sharp 0.35.5, the script), `apps/web/vite.config.ts` |
| Contracts | `src/files/files.ts` and its spec, `src/common/error.ts`, `src/index.ts` |
| API, database | `prisma/migrations/20261119200000_files_lock/migration.sql`, `prisma/schema.prisma` |
| API, domain | `domain/files/*`: `entry-name`, `relative-path`, `hidden-names`, `file-kind`, `conflict-name`, `byte-range`, `name-search`, `trash-record`, `password-policy`, `lock`, `client-device` |
| API, application | `application/files/*`: `browse-files`, `change-files`, `manage-trash`, `get-thumbnail`, `files-lock`, `files-error`, `file-store`, `thumbnails`, `files-lock-ports`, `files-limits`, `place-entry`, `upload-parts`, `file-entry` |
| API, infrastructure | `infrastructure/files/*`: `node-file-store`, `unconfigured-file-store`, `drive-reachability`, `time-limit`, `file-system-errors`, `sharp-thumbnailer`, `folder-thumbnail-cache`, `scrypt-password-hasher`, `random-session-tokens`; `infrastructure/database/prisma-files-lock-repository.ts` |
| API, interface | `interface/files/*` (three controllers, the guard, `session-cookie`, `request-device`, `content-headers`, `files-response`, the module), `interface/configuration/files-configuration.ts`, `configuration.module.ts`, `app.module.ts`, `repository/repository.module.ts`, `validation/contract-pipes.ts`, `validation/api-exception.filter.ts`, `configure-app.ts`, `milestones/milestones-triggers.ts` |
| API, command | `scripts/reset-files-password.ts`, `files-password-reset.ts`, `ask-for-password.ts` |
| API, tests | the spec files beside the modules (24 new, `milestones-triggers.spec.ts` edited), nine helpers in `apps/api/test`, `test/start-test-api.ts`, `test/integration/test-database.ts`, both vitest configurations |
| Web, style | `tokens/theme.ts`, `tokens/scale.ts`, `themes/default.ts`, `themes/default-dark.ts`, `theme-contrast.ts`, `format/files.ts` and its test, `index.ts`, `themes.test.ts` |
| Web, ui | `overlay/use-modal-focus.ts`, `PasswordField/*`, `Breadcrumb/*`, `BottomSheet/*`, `FullScreenViewer/*`, `files-controls.test.tsx`, `pixel/plan.ts`, `pixel/canvas.ts`, `pixel/PixelCanvas.tsx` and their tests, `index.ts` |
| Web, data | `http/request.ts`, `http/upload-request.ts` and its test, `endpoints/files-endpoints.ts`, `queries/files-queries.ts`, `queries/query-keys.ts`, `index.ts` |
| Web, features | `features/files/*` (27 files), `features/settings/SettingsPage.tsx`, `FilesPasswordForm.tsx`, `files-password-draft.ts`, `settings.module.css` |
| Web, app | `FilesRoute.tsx`, `routes.tsx`, `paths.ts`, `AppSidebar.tsx`, `files.test.tsx`, `settings-files.test.tsx`, `settings-and-profile.test.tsx` |
| Web, tests | `test/fake-files-api.ts`, `test/fake-api.ts`, `test/themes/test-contrast.ts` |

One dependency was added: sharp 0.35.5, in `apps/api`.
