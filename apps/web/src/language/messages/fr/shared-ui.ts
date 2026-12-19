import type { Messages } from "../en";

export const ui: Messages["ui"] = {
  dangerZone: "Zone sensible",
  states: {
    ok: "Tout va bien",
    warning: "À surveiller",
    problem: "Problème",
    unknown: "Inconnu",
  },
  steps: {
    waiting: "à faire",
    running: "en cours",
    done: "terminé",
    failed: "échec",
    skipped: "inutile",
  },
};
