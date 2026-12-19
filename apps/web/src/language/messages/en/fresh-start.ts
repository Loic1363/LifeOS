function daysText(days: number): string {
  return days === 1 ? "1 day" : `${String(days)} days`;
}

export const freshStart = {
  title: "Fresh start",
  description:
    "Start counting again from today. LifeOS deletes the statistics you choose, restarts the score from today and completes your weight curve up to today's weight. Your library, your Garmin data, your calendars, your routines, your goals, your weight history and your settings are always kept.",
  whatToReset: "What to reset",
  todayWeight: "Today's weight",
  continue: "Continue",
  confirmTitle: "Start fresh from today?",
  confirm: "Reset and start fresh",
  typeToConfirm: (word: string) => `Type ${word} to confirm`,
  backupFirst:
    "A backup of everything is taken first. Nothing is deleted if it fails.",
  undoPossible: (days: number) =>
    `You can undo the fresh start for ${String(days)} days, from this section.`,
  nothingDeleted: "No statistic is deleted: LifeOS only counts from today.",
  deletedLead: "These statistics are deleted:",
  deletedList: "Statistics deleted",
  protections: "What protects you",
  filesPassword: "Files password",
  working: "Backing up and resetting…",
  undo: "Undo the reset",
  undoTitle: "Undo the fresh start?",
  undoConfirm: "Restore the backup and undo",
  undoHint:
    "LifeOS restarts during the restore: this page reconnects by itself.",
  done: "Fresh start done",
  last: "Last fresh start",
  categories: {
    drinks: {
      title: "Drinks and alcohol",
      description:
        "Deletes every drink, drink time and alcohol-free period. Keeps your alcohol goals.",
    },
    outings: {
      title: "Outings",
      description:
        "Deletes every outing. Keeps the names of the people you saw.",
    },
    gym: {
      title: "Gym sessions",
      description:
        "Deletes every logged workout and its sets. Keeps your routines and exercises.",
    },
    daily: {
      title: "Other daily entries",
      description: "Deletes mood, energy and memos. Keeps every weight.",
    },
    milestones: {
      title: "Milestones",
      description:
        "Restarts at level 1 with no achievement and no coin. Experience, achievements and missions count again from tomorrow.",
    },
    plans: {
      title: "Routines history",
      description:
        "Deletes what was done, declined, postponed and missed. Keeps your routines, which count again from today.",
    },
  },
  weightBetween: (lowest: number, highest: number) =>
    `Enter a weight between ${String(lowest)} and ${String(highest)} kg.`,
  noEarlierWeight:
    "No weight was recorded before today: today's weight will be the first.",
  lastWeight: (weight: string, day: string) =>
    `Last recorded weight: ${weight} on ${day}.`,
  daysToEstimate: (days: number) =>
    `The ${daysText(days)} since then get an estimated weight, shown as estimated.`,
  todayWeightIs: (weight: string) => `Today's weight: ${weight}.`,
  estimatedBetween: (days: number, from: string) =>
    `${daysText(days)} between ${from} and today get an estimated weight.`,
  countsFrom: (day: string) => `LifeOS counts from ${day}.`,
  nothingWasDeleted: "Nothing was deleted.",
  wasReset: (titles: readonly string[]) =>
    `Reset: ${titles.join(", ").toLowerCase()}.`,
  gotEstimated: (days: number) => `${daysText(days)} got an estimated weight.`,
  undoUntil: (moment: string) => `You can undo it until ${moment}.`,
  undoExpired: (days: number) =>
    `It can no longer be undone: more than ${String(days)} days have passed.`,
  undoUnavailable: (reason: string) =>
    `It cannot be undone right now. ${reason}`.trim(),
  unavailable: (reason: string) => reason,
  undoWarning: (moment: string) =>
    `Undoing restores the backup of ${moment}, taken just before the fresh start. Everything entered in LifeOS since ${moment} will be lost from LifeOS. It is kept in a backup taken just before the restore, so it can still be recovered from the command line.`,
  never: "No fresh start was done on this installation.",
  performed: (moment: string, start: string, summary: string) =>
    `${moment}: ${start} ${summary}`,
};
