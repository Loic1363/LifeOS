import { toolsOf } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

export const settings: Messages["settings"] = {
  title: "Réglages",
  tabs: {
    general: "Général",
    versions: "Versions",
    status: "État du système",
  },
  language: {
    title: "Langue",
    description: "La langue de l’interface, sur tous vos appareils.",
    saveFailed:
      "La langue n’a pas pu être enregistrée. La précédente a été remise.",
  },
  appearance: {
    title: "Apparence",
    description:
      "Le thème change les couleurs et le style change la disposition de l’interface, sur tous vos appareils.",
    theme: "Thème",
    style: "Style",
    themeNames: {
      default: "Par défaut",
      "default-dark": "Par défaut sombre",
    },
    drinksLayout: {
      title: "Disposition de Boissons",
      description: "Comment le style Studio dispose la page Boissons.",
      names: { tabs: "Onglets", sidebar: "Barre latérale" },
      saveFailed:
        "La disposition de Boissons n’a pas pu être enregistrée. La précédente a été remise.",
    },
    themeSaveFailed:
      "Le thème n’a pas pu être enregistré. Le précédent a été remis.",
    styleSaveFailed:
      "Le style n’a pas pu être enregistré. Le précédent a été remis.",
    missingTheme: (stored, shown) =>
      `Le thème enregistré « ${stored} » n’est pas installé ici : ${shown} est affiché à la place.`,
    missingStyle: (stored, shown) =>
      `Le style enregistré « ${stored} » n’est pas installé ici : ${shown} est affiché à la place.`,
  },
  profile: {
    title: "Profil",
    description:
      "Votre nom et votre photo dans la barre du haut, et la date de naissance qui donne le succès d’anniversaire.",
    edit: "Modifier le profil",
    noBirthDate: "Aucune date de naissance",
  },
  goals: {
    title: "Objectifs",
    description:
      "Les objectifs de la semaine et le plan de poids sur lesquels repose le score.",
    edit: "Modifier les objectifs",
  },
  statistics: {
    title: "Statistiques",
    description:
      "Le premier jour pris en compte par tous les onglets d’Insights.",
    countFrom: "Compter les statistiques depuis le",
    earlierHint:
      "Une date plus ancienne donne des courbes plus longues et plus de liens.",
    useFirstDay: "Utiliser le premier jour",
    futureDate: "Choisissez un jour jusqu’à aujourd’hui.",
    notSaved: "La date n’a pas pu être enregistrée. Réessayez plus tard.",
    nothingLogged: "Rien n’est encore noté.",
    nothingLoggedAutomatic:
      "Rien n’est encore noté. Le premier jour avec une saisie sera utilisé.",
    isFirstDay: (day) => `Le ${day} est le premier jour avec une saisie.`,
    firstDayIs: (day) => `Le premier jour avec une saisie est le ${day}.`,
  },
  files: {
    title: "Fichiers",
    description:
      "Le mot de passe qui ouvre les fichiers. Celui du disque reste dans le système du serveur.",
    drive: "Disque",
    password: "Mot de passe",
    session: "Session",
    driveSetUp: "Configuré sur le serveur",
    driveNotSetUp: "Non configuré : pas de FILES_ROOT sur le serveur",
    passwordSet: "Défini",
    passwordNotSet: "Non défini",
    unlocked: "Déverrouillée sur ce navigateur",
    locked: "Verrouillée",
    currentPassword: "Mot de passe actuel",
    newPassword: "Nouveau mot de passe",
    newPasswordAgain: "Confirmer le nouveau mot de passe",
    changePassword: "Changer le mot de passe",
    setPassword: "Définir le mot de passe",
    atLeast: (characters) => `Au moins ${String(characters)} caractères`,
    atMost: (characters) => `Au plus ${String(characters)} caractères`,
    passwordsDiffer: "Les deux mots de passe sont différents",
    currentMissing: "Saisissez le mot de passe actuel",
    wrongCurrent: "Mot de passe actuel incorrect",
    passwordSaved:
      "Mot de passe enregistré. Les fichiers sont maintenant verrouillés sur tous vos appareils.",
    localOnly:
      "Définissez le mot de passe des fichiers sur l’ordinateur qui héberge LifeOS, ou avec npm run files:reset-password.",
    somethingWentWrong: "Un problème est survenu. Réessayez.",
    tooManyAttempts:
      "Trop de mots de passe incorrects. Réessayez un peu plus tard.",
    tooManyAttemptsFor: (delay) =>
      `Trop de mots de passe incorrects. Réessayez dans ${delay}.`,
  },
  about: {
    title: "À propos",
    description:
      "La version installée sur le serveur, sa base de données et ses sauvegardes.",
    version: "Version",
    released: "Publiée le",
    buildCommit: "Commit de la version",
    database: "Base de données",
    timeZone: "Fuseau horaire du serveur",
    lastBackup: "Dernière sauvegarde",
    developmentBuild: "Version de développement",
    noMigration: "Aucune migration appliquée",
    migrationsApplied: (applied) =>
      count(applied, {
        one: "migration appliquée",
        several: "migrations appliquées",
      }),
    noBackup: "Aucune sauvegarde",
    noBackupWarning:
      "Aucune sauvegarde n’a encore été faite. Faites-en une sur le serveur en suivant le guide d’exploitation.",
    staleBackupWarning:
      "La dernière sauvegarde date de plus de 36 heures. Vérifiez le service de sauvegarde sur le serveur.",
    backupKinds: {
      daily: "quotidienne",
      manual: "faite à la main",
      "pre-migration": "avant une migration",
      "pre-update": "avant une mise à jour",
      "pre-reset": "avant un nouveau départ",
    },
  },
};
