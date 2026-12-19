import type { Messages } from "../en";

export const charts: Messages["charts"] = {
  notEnoughData: "Pas encore assez de données",
  noValue: "Aucune valeur",
  thatDay: "Ce jour-là",
  weekAverage: "Moyenne sur 7 jours",
  dailyAverage: "moyenne par jour",
  missing: "Manquant",
  above: (band) => `Au-dessus : ${band.toLowerCase()}`,
  below: (band) => `En dessous : ${band.toLowerCase()}`,
  barByBar: (title) => `${title}, barre par barre`,
  pointByPoint: (title) => `${title}, point par point`,
  dayByDay: (title) => `${title}, jour par jour`,
  weekByWeek: (title) => `${title}, semaine par semaine`,
  stepByStep: {
    day: (title) => `${title}, jour par jour`,
    week: (title) => `${title}, semaine par semaine`,
    month: (title) => `${title}, mois par mois`,
  },
  reading: (heading, values) => `${heading} : ${values}`,
  readings: (values) => values.join(" ; "),
};
