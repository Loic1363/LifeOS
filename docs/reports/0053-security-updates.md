# Report 0053 — Security updates of vulnerable dependencies

## Summary

Complete. No critical advisory is left, and only one high is left. Of the 9 advisories found, 8 are fixed. One more advisory, rated low, comes with a fixed version. Two remain:

- **effect 3.20.0, high.** Prisma pins it exactly and has no fixed release in major 7.
- **minimatch 11.0.9, low.** @nestjs/cli pins it exactly. The @nestjs/cli update installed this version, and an advisory published on 4 December 2026 covers it. Development tooling only.

I changed three development dependencies, each within its major version, and ran `npm update` for one transitive package. There is no `overrides` entry. On the lead's answer to the stop rule, the transitive minimatch moved from 10 to 11.

All checks pass: `npm ci`, build, lint, format:check, test and test:integration. Two lines in `packages/contracts` changed so that lint passes with the new typescript-eslint (Deviation 1).

In the production images, the only change is cross-spawn 7.0.6 → 7.1.2 in the tools image. No git or gh command was run, `.env` was not opened, port 4000 was not queried, and nothing was written to `lifeos`.

## Part A — Inventory

`npm audit --json` (npm 11.20.0, Node 26.13.1) before the fixes reported 14 vulnerable packages: 1 critical, 5 high, 8 moderate. Most are parents that only carry the issue of a child. The underlying advisories concern three packages: cross-spawn, minimatch (two installed versions) and effect. The first patched versions come from the GitHub advisory database.

How a package reaches the images: the `api` image copies the closure of `zod` and the API's runtime dependencies. The `updater` image copies the closure of `zod`. The `tools` image copies the closure of `prisma` and `pg`. The `web` image is nginx with the static build only, and has no `node_modules`. I ran `infra/images/copy-dependency-closure.mjs` for each of them before and after the fixes:

- api: 124 packages
- updater: 1 package
- tools: 145 packages

Of the vulnerable packages, only the tools image held any: cross-spawn 7.0.6 and effect 3.20.0, both brought in by `prisma`. Everything else is build, lint or test tooling.

### Advisory table

Paths start at a direct dependency of a workspace. `@lifeos/api` is the workspace `apps/api`.

| # | Package (installed) | Advisory | Severity | Path | First patched | Reaches | Outcome |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | cross-spawn 7.0.6 | GHSA-ghv9-86vm-4v8m (CVE-2026-137199), command injection on Windows when spawning batch files | critical | `eslint` › cross-spawn; `@lifeos/api` › `prisma` › `@prisma/dev` › `foreground-child` › cross-spawn | 7.1.0 | tools image (through `prisma`), tooling | Fixed: `npm update cross-spawn`, now 7.1.2. Both parents ask for `^7.0.6`. |
| 2 | cross-spawn 7.0.6 | GHSA-m6qr-m48x-3xhh (CVE-2026-137198), argument injection on Windows | high | same as 1 | 7.1.0 | same as 1 | Fixed: 7.1.2 |
| 3 | cross-spawn 7.0.6 | GHSA-w3gc-668g-rf8f (CVE-2026-137197), command injection on Windows when the command is not a plain name | high | same as 1 | 7.1.1 | same as 1 | Fixed: 7.1.2 |
| 4 | minimatch 11.0.5 | GHSA-cf2h-pxjq-68xw (CVE-2026-140008), quadratic compile time for long wildcard patterns | high | `@lifeos/api` › `@nestjs/cli` › minimatch (pinned exactly) | 11.0.7 | tooling (`nest build`) | Fixed: `@nestjs/cli` 12.0.12 → 12.0.15, which pins minimatch 11.0.9 |
| 5 | minimatch 11.0.5 | GHSA-c859-jr93-m5j4 (CVE-2026-140006), `minimatch.escape()` output matches more or less than the input | moderate | same as 4 | 11.0.8 | tooling | Fixed: 11.0.9 |
| 6 | minimatch 11.0.5 | GHSA-hqmv-qgp3-jx75 (CVE-2026-140007), global pattern cache allows memory exhaustion | moderate | same as 4 | 11.0.8 | tooling | Fixed: 11.0.9 |
| 7 | minimatch 10.2.6 | GHSA-g3hv-75wg-m249 (CVE-2026-118764), denial of service via globparts amplification | moderate | `eslint` › minimatch; `eslint` › `@eslint/config-array` › minimatch; `typescript-eslint` › `@typescript-eslint/typescript-estree` › minimatch | 11.0.1 | tooling (lint) | Fixed: `eslint` 10.14.0 → 10.17.0 and `typescript-eslint` 8.72.2 → 8.75.0, which ask for minimatch `^11`. Now 11.0.13. Approved by the lead (Deviation 2). |
| 8 | minimatch 10.2.6 | GHSA-c859-jr93-m5j4 (CVE-2026-140006) | moderate | same as 7 | 11.0.8 | tooling | Fixed: 11.0.13 |
| 9 | effect 3.20.0 | GHSA-7589-6fvf-x4pw (CVE-2026-121707), ReDoS in `Schema.TemplateLiteral` compiled regex | high | `@lifeos/api` › `prisma` › `@prisma/config` › effect (pinned exactly) | 3.22.1 | tools image (through `prisma`), tooling | **Left**, see below |
| 10 | minimatch 11.0.9 | GHSA-3924-r96c-gp9w (CVE-2026-141514), a `__proto__` key in the options poisons the shared matcher cache | low | `@lifeos/api` › `@nestjs/cli` › minimatch (pinned exactly) | 11.0.10 | tooling (`nest build`) | **Left**, see below. Came with fix 4–6: it covers 11.0.6 to 11.0.9, so 11.0.5 was not affected. |

GitHub's alerts named three of these packages (cross-spawn, minimatch 11.0.5 and minimatch 10.2.6). effect (row 9) is a fourth one, which npm audit reports and the alerts did not mention.

## Part B — Fixes

Applied, in the spec's order of preference:

1. **Direct dependencies, within their major version, kept as exact versions:**
   - `@nestjs/cli` 12.0.12 → 12.0.15, in the `devDependencies` of `apps/api/package.json`.
   - `eslint` 10.14.0 → 10.17.0 and `typescript-eslint` 8.72.2 → 8.75.0, in the root `devDependencies`.
2. **Transitive update within range:** `npm update cross-spawn` (7.0.6 → 7.1.2).
3. **Overrides:** none. Each remaining advisory sits under a parent that pins an exact version, so no override is accepted by its parent.

Other changes in the lockfile:

- With eslint and typescript-eslint: `@eslint/config-array` 0.23.7, `eslint-scope` 9.1.3, `commander` 15.1.0 and `ignore` 7.0.17. eslint no longer depends on `esrecurse` or `@types/esrecurse`, so they are gone.
- With @nestjs/cli: `@angular-devkit/*` 22.2.7, with nested copies of `ajv` 8.20.0, `json-schema-traverse` 1.0.0 and `magic-string` 1.4.1.

All of these are development dependencies. The web image's runtime dependencies, Vite and Prisma are unchanged.

### npm audit after the fixes

The final audit reports 5 vulnerable packages: 0 critical, 3 high, 0 moderate, 2 low. They come from 2 advisories:

- **effect 3.20.0, GHSA-7589-6fvf-x4pw (high).** It is listed three times: effect, `@prisma/config` and `prisma`. It is left for three reasons:
  - `@prisma/config` 7.10.1 pins `effect` to exactly 3.20.0.
  - `prisma` 7.10.1 is the newest release of major 7. The next line is 8.0.0, which is still a release candidate.
  - npm's own fix is to downgrade `prisma` to 6.12.0, a major change, so I did not apply it.

  An override to 3.22.1 would force a version the parent does not accept.

  The exposure is small. `@prisma/config` only uses `Schema.Struct`, `String`, `optional`, `NullOr`, `Array`, `Boolean`, `NonEmptyString`, `Any`, `mutable` and `decodeUnknownEither`, never `Schema.TemplateLiteral`. Its input is the project's own `prisma.config.ts` and environment. In production this code runs only in the tools image, on the operator's commands.
- **minimatch 11.0.9, GHSA-3924-r96c-gp9w (low).** It is listed twice: minimatch and `@nestjs/cli`. It is left because `@nestjs/cli` 12.0.15, its newest release, pins minimatch to exactly 11.0.9. npm audit proposes `@nestjs/cli` 12.0.13 as the fix, but that release pins 11.0.5 and brings back the high advisory GHSA-cf2h-pxjq-68xw. It is development tooling only: `nest build` matches the project's own patterns.

## Part C — Checks

| Check | Result |
| --- | --- |
| `npm ci` from the updated lockfile | passes: 563 packages added; the postinstall builds `@lifeos/contracts` and generates the Prisma client |
| `npm run build` | passes |
| `npm run lint` | passes (after Deviation 1; the first run failed on two zod options) |
| `npm run format:check` | passes |
| `npm test` | contracts 441, api 4366 (+2 skipped), web 3482, updater 202, release 23: all pass, the same counts as report 0052 |
| `npm run test:integration` | 36 files, 403 tests pass, `Database target: host 127.0.0.1:5432, database lifeos_test` |

Before any install or build, nothing was listening on 4000 or 5173.

**Dependency closure per image after the fixes.** I ran the image script into a scratch folder, with the same arguments as `infra/Dockerfile`:

| Image | Packages copied | Vulnerable packages copied |
| --- | --- | --- |
| api | 124 | none of cross-spawn, minimatch or effect |
| updater | 1 | none of them |
| tools | 145 | cross-spawn **7.1.2** (patched), foreground-child 3.3.1, effect 3.20.0 (left, see above) |
| web | none: the image holds only the static build | none |

A comparison of package versions before and after shows a single difference across the three closures: cross-spawn 7.0.6 → 7.1.2 in tools. The images run `npm ci` with `--os=linux` on the same lockfile. cross-spawn, foreground-child and effect are plain JavaScript with no platform variants, so the Linux images copy the same versions.

**Local preview.** I started a scratch PostgreSQL container on 127.0.0.1:5433 and loaded `lifeos_preview` with the preview commands' own `migrate` and `demo-data`. A guard first confirmed the target was `host 127.0.0.1:5433, database lifeos_preview`. The API ran from `dist` with the preview environment on port 4100, and Vite on 5174. In headless Edge 158 at 1920 × 1080, Today loaded with the demo data: evolution score, alcohol-free timer, records, this week and the day list. The usual reward dialog of a fresh seed was on top. There were **no console errors and no exceptions**, the API log holds no error, and the Vite log holds no warning. Then I stopped the API, Vite and Edge, and removed the container.

## Deviations

1. **Lint fix in `packages/contracts`.** typescript-eslint 8.75 reports the zod option `message` in two `.refine()` calls as deprecated (`@typescript-eslint/no-deprecated`); 8.72 did not. I replaced `message:` with `error:`, the replacement zod 4 documents, in `fresh-start/fresh-start.ts` and `settings/settings.ts`. With a string value both produce the same issue text. `apps/api/src/interface/settings/settings.controller.spec.ts` asserts that text and still passes. The other options were to relax the rule in the lint configuration or keep the old typescript-eslint, which would leave two moderate advisories, so I chose this change.
2. **minimatch 10 → 11.** The minimatch 10.2.6 advisories have no fix in major 10. eslint 10.17.0 and typescript-eslint 8.75.0 stay within their major versions but depend on minimatch `^11`. Under the stop rule I asked before changing it, and the lead approved.
3. **"Only when the parent accepts it" (Part B 1).** I read this as "the parent's declared version range includes the patched version". Under that reading, no override applies to effect (parent pins 3.20.0) or to minimatch 11.0.9 (parent pins 11.0.9), so both are left and explained above. This is the conservative reading.

## Proposals for later specs

1. effect: move to the first `prisma` / `@prisma/client` / `@prisma/adapter-pg` 7.x release that requires effect 3.22.1 or later. Alternatively, if the lead accepts overriding an exact pin, add `"overrides": { "@prisma/config": { "effect": "3.22.1" } }` and run the migration and tools checks.
2. minimatch 11.0.9: take the next `@nestjs/cli` 12.0.x release that pins minimatch 11.0.10 or later.

## Files

New: `docs/specs/0053-security-updates.md`, this report.
Changed: `package.json` (`eslint`, `typescript-eslint`), `apps/api/package.json` (`@nestjs/cli`), `package-lock.json`, `packages/contracts/src/fresh-start/fresh-start.ts`, `packages/contracts/src/settings/settings.ts`.
Deleted: `docs/reports/0053-progress.md` (folded into this report).
