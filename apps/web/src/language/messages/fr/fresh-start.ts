import { toolsOf } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const DAY = { one: "jour", several: "jours" };

export const freshStart: Messages["freshStart"] = {
  title: "Nouveau départ",
  description:
    "Recommencez à compter à partir d’aujourd’hui. LifeOS supprime les statistiques que vous choisissez, relance le score dès aujourd’hui et complète votre courbe de poids jusqu’au poids du jour. Votre bibliothèque, vos données Garmin, vos calendriers, vos routines, vos objectifs, l’historique de votre poids et vos réglages sont toujours conservés.",
  whatToReset: "Ce qu’il faut remettre à zéro",
  todayWeight: "Poids du jour",
  continue: "Continuer",
  confirmTitle: "Repartir de zéro aujourd’hui ?",
  confirm: "Remettre à zéro et repartir",
  typeToConfirm: (word) => `Tapez ${word} pour confirmer`,
  backupFirst:
    "Tout est d’abord sauvegardé. Rien n’est supprimé si la sauvegarde échoue.",
  undoPossible: (days) =>
    `Vous pouvez annuler le nouveau départ pendant ${count(days, DAY)}, depuis cette section.`,
  nothingDeleted:
    "Aucune statistique n’est supprimée : LifeOS compte seulement à partir d’aujourd’hui.",
  deletedLead: "Ces statistiques sont supprimées :",
  deletedList: "Statistiques supprimées",
  protections: "Ce qui vous protège",
  filesPassword: "Mot de passe des fichiers",
  working: "Sauvegarde et remise à zéro…",
  undo: "Annuler la remise à zéro",
  undoTitle: "Annuler le nouveau départ ?",
  undoConfirm: "Restaurer la sauvegarde et annuler",
  undoHint:
    "LifeOS redémarre pendant la restauration : cette page se reconnecte toute seule.",
  done: "Nouveau départ effectué",
  last: "Dernier nouveau départ",
  categories: {
    drinks: {
      title: "Boissons et alcool",
      description:
        "Supprime toutes les boissons, leurs heures et les périodes sans alcool. Garde vos objectifs d’alcool.",
    },
    outings: {
      title: "Sorties",
      description:
        "Supprime toutes les sorties. Garde les noms des personnes vues.",
    },
    gym: {
      title: "Séances de gym",
      description:
        "Supprime toutes les séances notées et leurs séries. Garde vos routines et vos exercices.",
    },
    daily: {
      title: "Autres saisies du jour",
      description:
        "Supprime l’humeur, l’énergie et les mémos. Garde tous les poids.",
    },
    milestones: {
      title: "Parcours",
      description:
        "Reprend au Level 1, sans succès ni pièce. L’expérience, les succès et les missions comptent à nouveau dès demain.",
    },
    plans: {
      title: "Historique des routines",
      description:
        "Supprime ce qui a été fait, refusé, reporté ou manqué. Garde vos routines, qui comptent à nouveau dès aujourd’hui.",
    },
  },
  weightBetween: (lowest, highest) =>
    `Saisissez un poids entre ${String(lowest)} et ${String(highest)} kg.`,
  noEarlierWeight:
    "Aucun poids n’a été noté avant aujourd’hui : celui du jour sera le premier.",
  lastWeight: (weight, day) => `Dernier poids noté : ${weight}, le ${day}.`,
  daysToEstimate: (days) =>
    days === 1
      ? "Le jour écoulé depuis reçoit un poids estimé, affiché comme tel."
      : `Les ${count(days, DAY)} écoulés depuis reçoivent un poids estimé, affiché comme tel.`,
  todayWeightIs: (weight) => `Poids du jour : ${weight}.`,
  estimatedBetween: (days, from) =>
    `${count(days, DAY)} entre le ${from} et aujourd’hui ${days === 1 ? "reçoit" : "reçoivent"} un poids estimé.`,
  countsFrom: (day) => `LifeOS compte depuis le ${day}.`,
  nothingWasDeleted: "Rien n’a été supprimé.",
  wasReset: (titles) => `Remis à zéro : ${titles.join(", ").toLowerCase()}.`,
  gotEstimated: (days) =>
    `${count(days, DAY)} ${days === 1 ? "a" : "ont"} reçu un poids estimé.`,
  undoUntil: (moment) => `Vous pouvez l’annuler jusqu’au ${moment}.`,
  undoExpired: (days) =>
    `Il ne peut plus être annulé : plus de ${count(days, DAY)} ont passé.`,
  undoUnavailable: () =>
    "Il ne peut pas être annulé pour l’instant : sa sauvegarde ou le service de mise à jour n’est pas disponible.",
  unavailable: () =>
    "Un nouveau départ a besoin du service de mise à jour, qui fait d’abord la sauvegarde. Ce service n’est pas disponible pour l’instant.",
  undoWarning: (moment) =>
    `L’annulation restaure la sauvegarde du ${moment}, faite juste avant le nouveau départ. Tout ce que vous avez saisi depuis sera retiré de LifeOS. Une sauvegarde est faite juste avant la restauration : ces données restent récupérables en ligne de commande.`,
  never: "Aucun nouveau départ n’a été fait sur cette installation.",
  performed: (moment, start, summary) => `${moment} : ${start} ${summary}`,
};
