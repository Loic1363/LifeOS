export const settings = {
  title: "Settings",
  tabs: {
    general: "General",
    versions: "Versions",
    status: "System status",
  },
  language: {
    title: "Language",
    description: "The language of the interface, on every device.",
    saveFailed: "Couldn't save the language. It was put back.",
  },
  appearance: {
    title: "Appearance",
    description:
      "The theme changes the colors and the style changes the arrangement of the interface, on every device.",
    theme: "Theme",
    style: "Style",
    themeNames: {
      default: "Default",
      "default-dark": "Default Dark",
    },
    drinksLayout: {
      title: "Drinks layout",
      description: "How the Studio style arranges the Drinks page.",
      names: { tabs: "Tabs", sidebar: "Sidebar" },
      saveFailed: "Couldn't save the Drinks layout. It was put back.",
    },
    themeSaveFailed: "Couldn't save the theme. It was put back.",
    styleSaveFailed: "Couldn't save the style. It was put back.",
    missingTheme: (stored: string, shown: string) =>
      `The stored theme “${stored}” is not installed here, so ${shown} is shown.`,
    missingStyle: (stored: string, shown: string) =>
      `The stored style “${stored}” is not installed here, so ${shown} is shown.`,
  },
  profile: {
    title: "Profile",
    description:
      "Your name and photo in the top bar, and the birth date behind the birthday achievement.",
    edit: "Edit profile",
    noBirthDate: "No birth date set",
  },
  goals: {
    title: "Goals",
    description: "The weekly targets and the weight plan behind the score.",
    edit: "Edit goals",
  },
  statistics: {
    title: "Statistics",
    description: "The first day that every tab of Insights counts.",
    countFrom: "Count statistics from",
    earlierHint: "An earlier date brings longer series and more links.",
    useFirstDay: "Use the first day",
    futureDate: "Choose a day up to today.",
    notSaved: "The date could not be saved. Try again later.",
    nothingLogged: "Nothing is logged yet.",
    nothingLoggedAutomatic:
      "Nothing is logged yet. The first day with an entry will be used.",
    isFirstDay: (day: string) => `${day} is the first day with an entry.`,
    firstDayIs: (day: string) => `The first day with an entry is ${day}.`,
  },
  files: {
    title: "Files",
    description:
      "The password that opens Files. The password of the drive itself stays in the operating system of the server.",
    drive: "Drive",
    password: "Password",
    session: "Session",
    driveSetUp: "Set up on the server",
    driveNotSetUp: "Not set up: no FILES_ROOT on the server",
    passwordSet: "Set",
    passwordNotSet: "Not set",
    unlocked: "Unlocked on this browser",
    locked: "Locked",
    currentPassword: "Current password",
    newPassword: "New password",
    newPasswordAgain: "New password again",
    changePassword: "Change password",
    setPassword: "Set password",
    atLeast: (characters: number) =>
      `At least ${String(characters)} characters`,
    atMost: (characters: number) => `At most ${String(characters)} characters`,
    passwordsDiffer: "The two passwords differ",
    currentMissing: "Enter the current password",
    wrongCurrent: "Wrong current password",
    passwordSaved: "Password saved. Files are now locked on every device.",
    localOnly:
      "Set the Files password on the computer running LifeOS, or with npm run files:reset-password.",
    somethingWentWrong: "Something went wrong. Try again.",
    tooManyAttempts: "Too many wrong passwords. Try again later.",
    tooManyAttemptsFor: (delay: string) =>
      `Too many wrong passwords. Try again in ${delay}.`,
  },
  about: {
    title: "About",
    description:
      "The version running on the server, its database and its backups.",
    version: "Version",
    released: "Released",
    buildCommit: "Build commit",
    database: "Database",
    timeZone: "Server time zone",
    lastBackup: "Last backup",
    developmentBuild: "Development build",
    noMigration: "No migration applied",
    migrationsApplied: (applied: number) =>
      applied === 1
        ? "1 migration applied"
        : `${String(applied)} migrations applied`,
    noBackup: "No backup yet",
    noBackupWarning:
      "No backup has been taken yet. Take one on the server as the runbook explains.",
    staleBackupWarning:
      "The last backup is more than 36 hours old. Check the backup service on the server.",
    backupKinds: {
      daily: "daily",
      manual: "taken by hand",
      "pre-migration": "before a migration",
      "pre-update": "before an update",
      "pre-reset": "before a fresh start",
    },
  },
};
