# GitHub setup

The steps you take once on GitHub so that pull requests are checked, releases publish their images, and the Raspberry Pi can pull them. `<owner>` is the account that owns the repository, written in lower case in image names.

1. **Allow the two actions the workflows use.**
   Repository → Settings → Actions → General → "Actions permissions":
   1. Choose "Allow `<owner>`, and select non-`<owner>`, actions and reusable workflows".
   2. Tick "Allow actions created by GitHub". The workflows use only `actions/checkout` and `actions/setup-node`, each pinned to a full commit SHA. Leave "Allow actions by Marketplace verified creators" unticked and the list of allowed actions empty.
   3. Tick "Require actions to be pinned to a full-length commit SHA" if the page offers it.
   4. Save.

2. **Keep the default token narrow.**
   Same page, "Workflow permissions":
   1. Choose "Read repository contents and packages permissions".
   2. Leave "Allow GitHub Actions to create and approve pull requests" unticked.
   3. Save.

   Each workflow asks for more only where it needs it: the image job gets `packages: write`, the job that creates the GitHub Release gets `contents: write`. No other secret is used.

3. **Run the checks once.**
   Push a branch and open a pull request to `main` (`docs/operations/releases.md`, "A change"). The Actions tab shows the workflow "CI" and its job **Build, lint and test**. GitHub only offers a check as "required" after it has run once.

4. **Protect `main`.**
   Repository → Settings → Rules → Rulesets → New ruleset → New branch ruleset:
   1. Ruleset name: `main`. Enforcement status: Active.
   2. Target branches: Add target → Include default branch.
   3. Tick "Restrict deletions" and "Block force pushes".
   4. Tick "Require a pull request before merging". Required approvals: 0, since you merge your own pull requests.
   5. Tick "Require status checks to pass", then "Add checks" and choose **Build, lint and test**. Tick "Require branches to be up to date before merging".
   6. Leave the bypass list empty.
   7. Create.

   Tags are not covered by this ruleset, so pushing `vX.Y.Z` stays possible.

5. **Publish the first release.**
   Follow `docs/operations/releases.md`, "A release". When the workflow "Release" has finished, your profile → Packages shows `lifeos-api`, `lifeos-web` and `lifeos-tools`, and the repository → Releases shows the version.

6. **Check that the packages are private.**
   For each of the three packages: open it → Package settings:
   1. "Danger Zone" → the visibility must be **Private**. If it is not, change it to Private.
   2. "Manage Actions access": the LifeOS repository must be listed with the role **Write**. The images carry the label `org.opencontainers.image.source` that links them to the repository, so it normally is; if not, add the repository with Write.

7. **Create the read-only token for the Raspberry Pi.**
   Your profile picture → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic):
   1. Note: `LifeOS Raspberry Pi, pull only`.
   2. Expiration: 1 year, and put a reminder in your calendar a week before.
   3. Scopes: tick **`read:packages`** only.
   4. Generate token, and copy it at once: GitHub shows it only once.
   5. Use it in `docs/operations/raspberry-pi.md`, step 6. Do not store it in the repository or in the environment file.

   The token can read your packages and nothing else. When it expires, create a new one the same way and run step 6 of the runbook again.

8. **Watch the minutes.**
   A private repository has a monthly allowance of Actions minutes on the free plan (Settings → Billing and plans → Usage). Expect 10 to 15 minutes per pull request or push to `main`, and 20 to 25 per release. The images are kept in GitHub Packages, whose storage also counts against the free allowance: in the package settings you can delete old versions you will not go back to.
