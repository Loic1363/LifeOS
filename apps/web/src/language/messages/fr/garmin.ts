import type { Messages } from "../en";

export const garmin: Messages["garmin"] = {
  syncAction: "Synchroniser Garmin",
  syncNow: "Synchroniser",
  syncing: "Synchronisation…",
  checking: "Vérification de Garmin…",
  neverSynced: "Jamais synchronisé",
  notSetUp: "Garmin non configuré",
  statusUnavailable: "État de Garmin indisponible",
  startFailed: "La synchronisation n’a pas démarré",
  synced: (when) => `Synchronisé ${when}`,
  failed: (reason) => `Échec de la synchronisation : ${reason}`,
  errors: {
    not_configured: "aucune clé Garmin sur le serveur",
    key_rejected: "clé Garmin refusée",
    rate_limited: "Garmin demande de patienter",
    garmin_unavailable: "Garmin indisponible",
    unexpected_response: "réponse inattendue de Garmin",
    interrupted: "synchronisation interrompue",
  },
  keyExpired: (day) =>
    `Votre clé Garmin a expiré le ${day}. Créez-en une nouvelle dans Garmin Connect et mettez à jour le serveur.`,
  keyExpires: (day) =>
    `Votre clé Garmin expire le ${day}. Créez-en une nouvelle dans Garmin Connect et mettez à jour le serveur.`,
  settings: {
    title: "Garmin",
    description:
      "La clé et la fréquence de synchronisation se règlent sur le serveur. Elles sont affichées ici telles quelles.",
    connection: "Connexion",
    key: "Clé",
    lastSync: "Dernière synchronisation",
    automaticSync: "Synchronisation automatique",
    checkingConnection: "Vérification…",
    notSetUp: "Non configuré : aucune clé Garmin sur le serveur",
    keySet: "Clé enregistrée sur le serveur",
    keyRejected: "Clé refusée par Garmin",
    expiredOn: (day) => `A expiré le ${day}`,
    expiresOn: (day) => `Expire le ${day}`,
    off: "Désactivée",
    everyMinutes: (minutes) =>
      minutes === 1
        ? "Toutes les minutes"
        : `Toutes les ${String(minutes)} minutes`,
    everyHours: (hours) =>
      hours === 1 ? "Toutes les heures" : `Toutes les ${String(hours)} heures`,
    everyHoursAndMinutes: (hours, minutes) =>
      `Toutes les ${String(hours)} h ${String(minutes)} min`,
  },
};
