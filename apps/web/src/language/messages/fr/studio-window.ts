import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const WEEK: Noun = { one: "semaine", several: "semaines" };
const DAY: Noun = { one: "jour", several: "jours" };
const NIGHT: Noun = { one: "nuit", several: "nuits" };

export const studioWindow: Messages["studioWindow"] = {
  pages: (area) => `Pages de ${area}`,
  sections: (area) => `Rubriques de ${area}`,
  siblings: "Pages de cette rubrique",
  showList: "Afficher la liste des pages",
  hideList: "Masquer la liste des pages",
  keepList: "Garder la liste des pages ouverte",
  previous: (page) => `Page précédente : ${page}`,
  noPrevious: "Aucune page précédente",
  next: (page) => `Page suivante : ${page}`,
  noNext: "Aucune page suivante",
  inProgress: "en cours",
  over: {
    weeks: (weeks) => `sur ${count(weeks, WEEK)}`,
    days: (days) => `sur ${count(days, DAY)}`,
    nights: (nights) => `sur ${count(nights, NIGHT)}`,
  },
  averagePeriod: (over) => `(moyenne ${over})`,
  notEnoughWeeks: "Pas encore assez de semaines",
  notEnoughDays: "Pas encore assez de jours",
};
