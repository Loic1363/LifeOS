import { toolsOf, type Noun } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const WEEK: Noun = { one: "semaine", several: "semaines" };
const DAY: Noun = { one: "jour", several: "jours" };
const NIGHT: Noun = { one: "nuit", several: "nuits" };

export const studioWindow: Messages["studioWindow"] = {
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
