# Branches, pull requests and releases

ADR-0032. Every change reaches `main` through a pull request whose checks passed, and a version is a tag `vX.Y.Z` on `main`. You run every git and GitHub command yourself; no script of the repository runs git.

## The checks

`.github/workflows/ci.yml` runs on every pull request to `main` and on every push to `main`, in one job named **Build, lint and test**:

1. `npm ci`
2. `npm run build`
3. `npm run lint`
4. `npm run format:check`
5. `npm run test`
6. `npm run test:integration`, against a PostgreSQL 18.6 service container

The job runs with `TZ=Europe/Brussels`, the time zone of LifeOS: several web tests read dates in local time. `npm run lint` lints `apps/api`, `apps/web`, then `packages` and `tools`, then every other file, each in its own process: typed linting of all four workspaces in one process needs about 2.7 GB of heap, more than the 2 GB that Node gives itself on the runner, while the largest workspace needs about 1.4 GB. Expect 10 to 15 minutes; most of it is `npm ci` and the web tests.

## A change

1. Start a branch from an up-to-date `main`:
   ```
   git switch main
   git pull --ff-only
   git switch -c task/0033-in-app-update
   ```
2. Work and commit on the branch. Run `npm run build`, `npm run lint`, `npm run format:check`, `npm run test` and `npm run test:integration` locally before pushing.
3. Push the branch and open a pull request to `main`:
   ```
   git push -u origin task/0033-in-app-update
   ```
4. Wait for **Build, lint and test** to pass on the pull request. `main` refuses the merge until it does (`docs/operations/github-setup.md`, step 4).
5. Merge the pull request, then delete the branch.

## A release

A release is a version number, a section of `CHANGELOG.md` and three container images. Versions follow semantic versioning: `0.1.0` is the first, a pre-release such as `0.2.0-rc.1` may come before a version.

1. From an up-to-date `main`, run:
   ```
   npm run release
   ```
   It asks for the next version, or takes it as `npm run release -- 0.2.0`. It refuses a version that is not above the current one. It writes the version into every `package.json` and into `package-lock.json`, adds a dated section to `CHANGELOG.md` listing the task reports whose number is above the last one already listed, prints the section, then prints the git commands below with the real version. It runs none of them.
2. Commit on a release branch and push it:
   ```
   git switch -c release/v0.2.0
   git add CHANGELOG.md package-lock.json package.json packages/contracts/package.json apps/api/package.json apps/web/package.json tools/release/package.json
   git commit -m "Release v0.2.0"
   git push -u origin release/v0.2.0
   ```
3. Open a pull request from `release/v0.2.0` to `main`, wait for the checks and merge it.
4. Tag the merged commit on `main` and push the tag:
   ```
   git switch main
   git pull --ff-only
   git tag -a v0.2.0 -m "LifeOS 0.2.0"
   git push origin v0.2.0
   ```
5. The tag starts `.github/workflows/release.yml`:
   1. the same checks as a pull request;
   2. a check that the tag equals the version of `package.json`;
   3. the images `lifeos-api`, `lifeos-web` and `lifeos-tools`, each for `linux/amd64` and `linux/arm64`, pushed to `ghcr.io/<owner>/` with the tag of the version, and with `latest` too unless the version is a pre-release;
   4. a GitHub Release named after the version, whose text is the section of `CHANGELOG.md`, marked as a pre-release when the version has a pre-release part.

   Expect 20 to 25 minutes in all, a little less once the image layers are in the registry cache (`:buildcache` tags).
6. Install it on the Raspberry Pi: `docs/operations/raspberry-pi.md`, "Install a new version". The Pi always names its version in `LIFEOS_VERSION`; it never uses `latest`.

If a release workflow fails after the images were pushed, fix the cause on a branch, merge it, and release the next patch version: a tag is never moved.

## Line endings

`.gitattributes` stores every text file with LF line endings and checks them out with LF, on Windows too, and marks pictures, fonts, sounds, videos, PDF files and archives as binary. The images, the shell lines of the Dockerfile and `format:check` depend on it.

Files committed before `.gitattributes` keep the endings they were stored with until they are renormalised once. On a clean working tree (nothing to commit), on a branch:

```
git switch -c chore/line-endings
git add --renormalize .
git status
git commit -m "Store text files with LF line endings"
git push -u origin chore/line-endings
```

`git status` lists the files whose stored endings change; when it lists none, there is nothing to commit and the branch can be deleted. Merge the pull request as any other. These commands are written here for you to run; no script runs them.

## What a version carries

| Where | What |
| --- | --- |
| `package.json` files | The version, the same in all five, and the version of `@lifeos/contracts` that the API and the web app depend on |
| The images | `LIFEOS_VERSION`, `LIFEOS_RELEASE_DATE` (the date of its `CHANGELOG.md` section) and `LIFEOS_COMMIT` (the commit of the tag) |
| `GET /api/health` | `version` |
| `GET /api/about`, Settings → About | Version, release date, build commit, migration level, time zone of the server, last backup |

A development build shows the version of `package.json`, "Development build" for the release date and the commit.

## The data after the move to the Raspberry Pi

Once the data is imported on the Pi (`docs/operations/raspberry-pi.md`, step 9), the Pi is the reference. The database `lifeos` on the PC becomes an old copy: enter nothing there any more. Work on test data instead:

```
npm run db:seed -- lifeos_test
```

then start the API against it for the session, in PowerShell, with the user, password and host of the `DATABASE_URL` of your `.env`:

```
$env:DATABASE_URL = "postgresql://<user>:<password>@<host>:5432/lifeos_test"; npm run dev:api
```

The `.env` file keeps `lifeos`: the integration tests and `db:seed` derive `lifeos_test` from it.
