const NO_ORIGINAL_REASON: (reason: string) => string | null = () => null;

export const updates = {
  filesPassword: "Files password",
  passwordHint:
    "Installing, going back and changing these settings ask for the Files password.",
  working: "Working…",
  steps: {
    download: (version: string) => `Download version ${version}`,
    backUp: "Back up the database",
    stop: "Stop LifeOS",
    restoreBeforeFreshStart: "Restore the backup taken before the fresh start",
    restoreOlderVersion: "Restore the backup of the older version",
    restoreOf: (moment: string) => `Restore the backup of ${moment}`,
    restoreBeforeUpdate: "Restore the backup taken before the update",
    installStack: (version: string) => `Install the stack of ${version}`,
    putStackBack: (version: string) => `Put the stack of ${version} back`,
    start: (version: string) => `Start ${version}`,
    startAgain: (version: string) => `Start ${version} again`,
    checkHealthy: (version: string) => `Check that ${version} is healthy`,
    removeKeptDatabase: "Remove the database kept aside",
    updateUpdater: "Update the updater",
    startLifeOsAgain: "Start LifeOS again",
    startLifeOsUnchanged: "Start LifeOS again, unchanged",
    checkLifeOsHealthy: "Check that LifeOS is healthy",
  },
  restoreTitles: {
    running: "Undoing the fresh start",
    succeeded: "The fresh start was undone",
    "not-applied": "The fresh start was not undone",
    "rolled-back": "The fresh start was not undone",
    failed: "The undo of the fresh start failed",
  },
  restoreRunning:
    "LifeOS restarts during the restore: this page reconnects by itself.",
  restoreSucceeded:
    "Your data is back as it was just before the fresh start. Reload the page to see it.",
  restoreNotApplied: (reason: string) =>
    `Nothing changed: the fresh start is still in place. ${reason}`.trim(),
  statusSaysWhatToDo: (reason: string) =>
    `${reason} System status says what to do.`.trim(),
  preparing: "Preparing…",
  restoreResult: "The data from before the fresh start is back.",
  nothingChanged: "Nothing changed.",
  needsAttention: "LifeOS needs attention.",
  overlines: {
    restoreRunning: "Restore in progress",
    restoreFinished: "Restore finished",
    installationRunning: "Installation in progress",
    installationFinished: "Installation finished",
  },
  stepsOfRestore: "Steps of the restore",
  stepsOfInstallation: "Steps of the installation",
  stepsLabel: "Steps",
  goingBackTo: (version: string) => `Going back to LifeOS ${version}`,
  installing: (version: string) => `Installing LifeOS ${version}`,
  installed: (version: string) => `LifeOS ${version} is installed`,
  notInstalled: (version: string) => `LifeOS ${version} was not installed`,
  rolledBack: (version: string, earlier: string) =>
    `Version ${version} failed and LifeOS went back to ${earlier}`,
  rollbackFailed: (version: string, earlier: string) =>
    `Version ${version} failed, and going back to ${earlier} failed too`,
  installRunning:
    "LifeOS restarts during the installation: this page reconnects by itself.",
  restRunsNormally: (reason: string) =>
    `${reason} Everything else runs normally.`.trim(),
  runsHealthy: (version: string) =>
    `Version ${version} runs and is healthy. Reload the page to use it.`,
  stillRuns: (version: string, reason: string) =>
    `Nothing changed: version ${version} still runs. ${reason}`.trim(),
  notHealthy: "The new version did not become healthy.",
  resultRuns: (version: string) => `LifeOS ${version} runs.`,
  resultStillRuns: (version: string) =>
    `Nothing changed: LifeOS ${version} still runs.`,
  resultRunsAgain: (version: string) => `LifeOS runs ${version} again.`,
  failureReason: (_code: string | null, reason: string) => reason,
  originalReason: NO_ORIGINAL_REASON,
  failureActions: {
    "pull-unauthorized":
      "Renew the registry token on the server, as the runbook explains, then install the version again.",
    "pull-failed":
      "Check that the server reaches the internet, then install the version again.",
    "backup-failed":
      "Nothing was installed. Check the free space and the backup service in System status.",
    "health-timeout":
      "The details show the logs of the services that did not start.",
    unhealthy: "The details show the logs of the service that kept stopping.",
    "migration-failed": "The details show the logs of the migrations.",
    "rollback-failed":
      "LifeOS may not run normally. Follow System status, or the command-line way of the runbook.",
  },
  updatedOvernight: (version: string) =>
    `LifeOS was updated to ${version} overnight`,
  notInstalledOvernight: (version: string) =>
    `Version ${version} was not installed overnight`,
  goBackTo: (version: string) => `Go back to ${version}`,
  install: (version: string) => `Install ${version}`,
  noUpdaterInVersion: (version: string) =>
    `Version ${version} has no updater, so going back to it is done from the command line (runbook, "Go back to an earlier version").`,
  restoreWarning: (version: string, moment: string) =>
    `Going back to ${version} restores the backup of ${moment}, taken when LifeOS left ${version}. Everything entered in LifeOS since ${moment} will be lost from LifeOS. It is kept in a backup taken just before the restore, so it can still be recovered from the command line.`,
  planRefusal: (_code: string, message: string) => message,
  planUpdate: (version: string, installed: string) =>
    `LifeOS backs up the database, installs ${version}, checks that it is healthy and goes back to ${installed} by itself if it is not.`,
  planNothingMigrated: (version: string) =>
    `Nothing migrated the database since ${version}, so no backup needs to be restored. A backup is taken first.`,
  releasesState: {
    noToken:
      "Releases cannot be read: no releases token is set. Enter one under Tokens.",
    notConfigured:
      "This build does not know its repository, so it cannot read releases.",
    unreachable: (detail: string) =>
      `Releases cannot be read right now. ${detail}`.trim(),
    refused: (detail: string) =>
      `GitHub refused the releases token. ${detail} Enter a new one under Tokens.`,
  },
  updaterState: {
    notConfigured:
      "This LifeOS runs without its updater: versions are installed from the command line.",
    unreachable:
      "The updater does not answer, so nothing can be installed right now. System status says what to do.",
  },
  stateWords: {
    running: "In progress",
    succeeded: "Installed",
    "not-applied": "Not installed",
    "rolled-back": "Went back",
    failed: "Needs attention",
  },
  restoreStateWords: {
    running: "In progress",
    succeeded: "Undone",
    "not-applied": "Not undone",
    "rolled-back": "Not undone",
    failed: "Needs attention",
  },
  triggerWords: {
    user: "from LifeOS",
    automatic: "automatically",
    "command-line": "from the command line",
  },
  undoHistoryTitle: "Undo of the fresh start",
  versions: {
    relations: { newer: "Newer", installed: "Installed", older: "Older" },
    prerelease: "Pre-release",
    automaticTitle: "Automatic updates",
    automaticDescription:
      "When on, LifeOS installs each new full release at night, after the daily backup. A version that failed is never tried again by itself.",
    automaticLabel: "Install new versions automatically",
    turnOn: "Turn automatic updates on",
    turnOff: "Turn automatic updates off",
    tokensTitle: "Tokens",
    tokensDescription:
      "The releases token reads the published versions; it is kept on the server and never shown again. The registry token stays on the server; enter its expiry date to be warned 30 days before.",
    releasesTokenSet: "Releases token set",
    noReleasesToken: "No releases token",
    expiresOn: (day: string) => `Expires on ${day}`,
    replaceReleasesToken: "Replace the releases token",
    releasesToken: "Releases token",
    releasesTokenHint:
      "A fine-grained token that starts with github_pat_ (docs/operations/github-setup.md, step 8).",
    saveToken: "Save the token",
    removeToken: "Remove it",
    registryExpiry: "Registry token expires on",
    notEntered: "Not entered yet.",
    entered: (day: string) => `Entered: ${day}.`,
    saveDate: "Save the date",
    forgetDate: "Forget the date",
    saveReleasesToken: "Save the releases token",
    removeReleasesToken: "Remove the releases token",
    saveExpiry: "Save the expiry date",
    installedTitle: "Installed version",
    lastChange: (change: string, state: string) =>
      `Last change: ${change}, ${state.toLowerCase()}`,
    title: "Versions",
    description:
      "Every published version, newest first. Install a newer one, or go back to an older one.",
    showPrereleases: "Show pre-releases",
    hiddenPrereleases: (hidden: number) =>
      hidden === 1
        ? "1 pre-release is hidden."
        : `${String(hidden)} pre-releases are hidden.`,
    historyTitle: "History",
    historyDescription: "Every update and rollback, newest first.",
    noHistory: "No update or rollback yet.",
  },
  dialogs: {
    available: (version: string) => `LifeOS ${version} is available`,
    installedOverline: (version: string) => `Installed: ${version}`,
    skip: "Skip this version",
    later: "Later",
    updateNow: "Update now",
    published: (day: string) => `Published ${day}`,
    installHint: (installed: string, version: string) =>
      `LifeOS backs up the database first and goes back to ${installed} by itself if ${version} does not start.`,
    automaticUpdate: "Automatic update",
    update: "Update",
    ok: "OK",
    notesUnreadable: "The notes of this version cannot be read right now.",
    whatHappened: "What happened",
    didNotStart: "The new version did not start.",
    goBackToLifeOs: (version: string) => `Go back to LifeOS ${version}`,
    installLifeOs: (version: string) => `Install LifeOS ${version}`,
    lookingAtPlan: "Looking at what this installation involves…",
    restoreAndGoBack: "Restore the backup and go back",
    reload: "Reload LifeOS",
    elapsed: "Elapsed time",
    restarting: "LifeOS is restarting. This page reconnects by itself.",
    done: "Done",
    keepOpen: (summary: string) =>
      `${summary} You can keep this page open, or come back to it.`,
    detailsTitle: "Details of the operation",
    detailsUnreadable: "The details cannot be read right now.",
    took: (time: string) => `Took ${time}`,
    backupBefore: (name: string) => `Backup taken before: ${name}`,
    backupRestored: (name: string) => `Backup restored: ${name}`,
    logs: "Logs",
    noNotes: "This version has no notes.",
    showAllNotes: (items: number) => `Show all ${String(items)}`,
    showLess: "Show less",
  },
  status: {
    summary: "Summary",
    checks: "Checks",
    checksLabel: "Checks, problems first",
    eachService: "Each service",
    checkedAt: (moment: string) => `Checked ${moment}`,
    checkAgain: "Check again",
    serviceDone: (service: string) => `${service}: done`,
    serviceStopped: (service: string, exitCode: string) =>
      `${service}: stopped with the exit code ${exitCode}`,
    serviceState: (service: string, state: string, health: string | null) =>
      health === null
        ? `${service}: ${state}`
        : `${service}: ${state}, ${health}`,
    services: "Services",
    servicesUnknown:
      "The services cannot be read while the updater does not answer.",
    servicesFailing: (services: readonly string[]) => `${services.join("; ")}.`,
    servicesRun: (services: number) =>
      `All ${String(services)} services run as they should.`,
    servicesAction:
      'Look at the details of the last operation in Versions. If a service stays down, restart LifeOS from the command line (runbook, "Every day").',
    database: "Database",
    databaseAnswers: "The database answers.",
    databaseSilent: "The database does not answer.",
    databaseAction:
      'Restart LifeOS from the command line (runbook, "Every day").',
    lastBackup: "Last backup",
    noBackup: "No backup has been taken yet.",
    noBackupAction: 'Take one from the command line (runbook, "Backups").',
    backup: (moment: string, ago: string, kind: string, size: string) =>
      `${moment} (${ago}), ${kind}, ${size}.`,
    staleBackupAction:
      'The last backup is more than 36 hours old: check the backup service (runbook, "Backups").',
    lastOperation: "Last update or rollback",
    noOperation: "No update or rollback yet.",
    operationAction: "Open it in Versions to see its steps and logs.",
    undone: (moment: string) => `The fresh start was undone on ${moment}.`,
    undoing: "The fresh start is being undone.",
    undoFailed: (moment: string, reason: string) =>
      `Undo of the fresh start, ${moment}: ${reason}`,
    didNotSucceed: "it did not succeed",
    installedOn: (version: string, moment: string, note: string | null) =>
      `LifeOS ${version} was installed on ${moment}.${note === null ? "" : ` ${note}`}`,
    beingInstalled: (version: string) =>
      `LifeOS ${version} is being installed.`,
    updateFailed: (version: string, moment: string, reason: string) =>
      `${version}, ${moment}: ${reason}`,
    dataDisk: "Free space of the LifeOS data",
    dataDiskUnknown: "The free space of the LifeOS disk could not be read.",
    dataDiskSpace: (space: string) =>
      `${space} on the disk of the LifeOS data, which also holds Docker's images.`,
    dataDiskRefused:
      'Updates are refused below 3 GB free. Remove the images of old versions (runbook, "Disk space").',
    dataDiskWarning:
      'Space is getting short: remove the images of old versions soon (runbook, "Disk space").',
    shareDisk: "Free space of the share",
    filesNotSetUp: "Files is not set up on this server.",
    shareDiskUnknown: "The free space of the share could not be read.",
    shareDiskSpace: (space: string) => `${space} on the share of Files.`,
    shareDiskAction:
      "Free space on the share, for example by emptying the trash of Files.",
    updater: "Updater",
    updaterStates: {
      reachable: "The updater answers.",
      unreachable: "The updater does not answer.",
      "not-configured": "This LifeOS runs without its updater.",
    },
    updaterAction:
      'Restart LifeOS from the command line; the updater starts with it (runbook, "Every day").',
    releases: "Releases",
    releasesChecked: (ago: string) => ` Checked ${ago}.`,
    releasesReadable: (checked: string) => `Releases are read.${checked}`,
    releasesNoToken: "Releases cannot be read: no releases token is set.",
    releasesNotConfigured: "This build does not know its repository.",
    releasesUnreachable: (detail: string | null, checked: string) =>
      `${detail ?? "GitHub cannot be reached."}${checked}`,
    releasesRefused: (detail: string | null) =>
      detail ?? "GitHub refused the releases token.",
    enterReleasesToken:
      "Enter a releases token in Versions (github-setup.md says how to create it).",
    renewReleasesToken:
      "Create a new releases token (github-setup.md) and enter it in Versions.",
    expiryUnknown: "Its expiry is not known.",
    expiry: (daysLeft: string, day: string) => `It ${daysLeft} (${day}).`,
    releasesToken: "Releases token",
    noReleasesToken: "No releases token is set.",
    registryToken: "Registry token",
    registryRefused: "The registry refused the last download of a version.",
    registryRefusedAction:
      'The registry token on the server must be renewed (runbook, "The registry token"), then enter its new expiry in Versions.',
    registryUnknown:
      "Its expiry is not known: enter it in Versions to be warned in time.",
    renewRegistryToken:
      'Renew the registry token on the server (runbook, "The registry token"), then enter its new expiry in Versions.',
    lastFreshStart: "Last fresh start",
    problems: (problems: number) =>
      problems === 1
        ? "1 problem needs attention"
        : `${String(problems)} problems need attention`,
    warnings: (warnings: number) =>
      warnings === 1
        ? "Everything works, with 1 point to watch"
        : `Everything works, with ${String(warnings)} points to watch`,
    fine: "Everything is fine",
  },
};
