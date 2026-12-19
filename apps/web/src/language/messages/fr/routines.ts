import type { Messages } from "../en";

export const routines: Messages["routines"] = {
  anyTime: "À tout moment de la journée",
  anyDayUntil: (day) => `N’importe quel jour jusqu’au ${day}`,
  start: "Commencer",
  done: "Fait",
  anotherDay: "Un autre jour",
  doneAnotherDay: (title) => `Marquer ${title} comme fait un autre jour`,
  decline: "Refuser",
  declineNamed: (title) => `Refuser ${title}`,
  postpone: "Reporter",
  postponeNamed: (title) => `Reporter ${title}`,
  notDone: "Pas fait",
  notDoneNamed: (title) => `Marquer ${title} comme pas fait`,
  undo: "Annuler",
  undoNamed: (title) => `Annuler pour ${title}`,
  more: (title) => `Autres actions pour ${title}`,
  doneOn: "Fait le",
  postponeTo: "Reporter au",
  markDone: "Marquer comme fait",
  move: "Déplacer",
  failed: "L’enregistrement a échoué.",
};
