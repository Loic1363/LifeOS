import { toolsOf } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

const FAILURES: Readonly<Record<string, string>> = {
  "pull-unauthorized":
    "Le registre a refusé le téléchargement : son jeton n’est plus valide.",
  "pull-failed": "La nouvelle version n’a pas pu être téléchargée.",
  "definition-invalid":
    "La nouvelle version n’est pas installable telle quelle.",
  "backup-failed": "La sauvegarde n’a pas pu être faite.",
  "restore-failed": "La sauvegarde n’a pas pu être restaurée.",
  "apply-failed": "Les services de LifeOS n’ont pas pu être démarrés.",
  "migration-failed": "La base de données n’a pas pu être mise à jour.",
  unhealthy: "Un service de la nouvelle version s’arrêtait sans cesse.",
  "health-timeout": "La nouvelle version n’a pas démarré à temps.",
  interrupted: "L’opération a été interrompue.",
  "rollback-failed": "Le retour à la version précédente a échoué.",
  "handover-failed":
    "Le service de mise à jour n’a pas pu se mettre à jour lui-même.",
};

const PLAN_REFUSALS: Readonly<Record<string, string>> = {
  "already-installed": "Cette version est déjà installée.",
  "no-updater":
    "Cette version n’a pas de service de mise à jour : le retour se fait en ligne de commande.",
  "low-space":
    "Il n’y a pas assez d’espace libre sur le disque de LifeOS pour installer une version.",
  busy: "Une autre opération est déjà en cours.",
  "no-backup":
    "Aucune sauvegarde de cette version n’est gardée sur le serveur : le retour n’est pas possible d’ici.",
};

const SERVICE_STATES: Readonly<Record<string, string>> = {
  running: "en marche",
  exited: "arrêté",
  created: "créé",
  restarting: "en cours de redémarrage",
  paused: "en pause",
  dead: "arrêté",
  healthy: "en bon état",
  unhealthy: "en mauvais état",
  starting: "en cours de démarrage",
};

function stateWord(state: string): string {
  return SERVICE_STATES[state] ?? state;
}

export const updates: Messages["updates"] = {
  filesPassword: "Mot de passe des fichiers",
  passwordHint:
    "Installer, revenir en arrière ou changer ces réglages demande le mot de passe des fichiers.",
  working: "En cours…",
  steps: {
    download: (version) => `Télécharger la version ${version}`,
    backUp: "Sauvegarder la base de données",
    stop: "Arrêter LifeOS",
    restoreBeforeFreshStart:
      "Restaurer la sauvegarde faite avant le nouveau départ",
    restoreOlderVersion: "Restaurer la sauvegarde de l’ancienne version",
    restoreOf: (moment) => `Restaurer la sauvegarde du ${moment}`,
    restoreBeforeUpdate: "Restaurer la sauvegarde faite avant la mise à jour",
    installStack: (version) => `Installer les services de la ${version}`,
    putStackBack: (version) => `Remettre les services de la ${version}`,
    start: (version) => `Démarrer la ${version}`,
    startAgain: (version) => `Redémarrer la ${version}`,
    checkHealthy: (version) => `Vérifier que la ${version} fonctionne bien`,
    removeKeptDatabase: "Supprimer la base de données mise de côté",
    updateUpdater: "Mettre à jour le service de mise à jour",
    startLifeOsAgain: "Redémarrer LifeOS",
    startLifeOsUnchanged: "Redémarrer LifeOS sans changement",
    checkLifeOsHealthy: "Vérifier que LifeOS fonctionne bien",
  },
  restoreTitles: {
    running: "Annulation du nouveau départ",
    succeeded: "Le nouveau départ a été annulé",
    "not-applied": "Le nouveau départ n’a pas été annulé",
    "rolled-back": "Le nouveau départ n’a pas été annulé",
    failed: "L’annulation du nouveau départ a échoué",
  },
  restoreRunning:
    "LifeOS redémarre pendant la restauration : cette page se reconnecte toute seule.",
  restoreSucceeded:
    "Vos données sont revenues comme juste avant le nouveau départ. Rechargez la page pour les voir.",
  restoreNotApplied: (reason) =>
    `Rien n’a changé : le nouveau départ est toujours en place. ${reason}`.trim(),
  statusSaysWhatToDo: (reason) =>
    `${reason} L’état du système indique quoi faire.`.trim(),
  preparing: "Préparation…",
  restoreResult: "Les données d’avant le nouveau départ sont revenues.",
  nothingChanged: "Rien n’a changé.",
  needsAttention: "LifeOS demande votre attention.",
  overlines: {
    restoreRunning: "Restauration en cours",
    restoreFinished: "Restauration terminée",
    installationRunning: "Installation en cours",
    installationFinished: "Installation terminée",
  },
  stepsOfRestore: "Étapes de la restauration",
  stepsOfInstallation: "Étapes de l’installation",
  stepsLabel: "Étapes",
  goingBackTo: (version) => `Retour à LifeOS ${version}`,
  installing: (version) => `Installation de LifeOS ${version}`,
  installed: (version) => `LifeOS ${version} est installé`,
  notInstalled: (version) => `LifeOS ${version} n’a pas été installé`,
  rolledBack: (version, earlier) =>
    `La version ${version} a échoué et LifeOS est revenu à la ${earlier}`,
  rollbackFailed: (version, earlier) =>
    `La version ${version} a échoué, et le retour à la ${earlier} aussi`,
  installRunning:
    "LifeOS redémarre pendant l’installation : cette page se reconnecte toute seule.",
  restRunsNormally: (reason) =>
    `${reason} Tout le reste fonctionne normalement.`.trim(),
  runsHealthy: (version) =>
    `La version ${version} fonctionne bien. Rechargez la page pour l’utiliser.`,
  stillRuns: (version, reason) =>
    `Rien n’a changé : la version ${version} est toujours en place. ${reason}`.trim(),
  notHealthy: "La nouvelle version n’a pas fonctionné correctement.",
  resultRuns: (version) => `LifeOS ${version} est en marche.`,
  resultStillRuns: (version) =>
    `Rien n’a changé : LifeOS ${version} est toujours en marche.`,
  resultRunsAgain: (version) => `LifeOS est revenu à la ${version}.`,
  failureReason: (code, reason) =>
    reason === "" ? "" : (FAILURES[code ?? ""] ?? "L’opération a échoué."),
  originalReason: (reason) => `Message d’origine : « ${reason} »`,
  failureActions: {
    "pull-unauthorized":
      "Renouvelez le jeton du registre sur le serveur en suivant le guide d’exploitation, puis relancez l’installation.",
    "pull-failed":
      "Vérifiez que le serveur accède à internet, puis relancez l’installation.",
    "backup-failed":
      "Rien n’a été installé. Vérifiez l’espace libre et le service de sauvegarde dans l’état du système.",
    "health-timeout":
      "Les détails montrent les journaux des services qui n’ont pas démarré.",
    unhealthy:
      "Les détails montrent les journaux du service qui s’arrêtait sans cesse.",
    "migration-failed": "Les détails montrent les journaux des migrations.",
    "rollback-failed":
      "LifeOS peut mal fonctionner. Suivez l’état du système, ou la méthode en ligne de commande du guide d’exploitation.",
  },
  updatedOvernight: (version) =>
    `LifeOS est passé à la ${version} pendant la nuit`,
  notInstalledOvernight: (version) =>
    `La version ${version} n’a pas été installée cette nuit`,
  goBackTo: (version) => `Revenir à la ${version}`,
  install: (version) => `Installer la ${version}`,
  noUpdaterInVersion: (version) =>
    `La version ${version} n’a pas de service de mise à jour : le retour se fait en ligne de commande (guide d’exploitation).`,
  restoreWarning: (version, moment) =>
    `Revenir à la ${version} restaure la sauvegarde du ${moment}, faite quand LifeOS a quitté cette version. Tout ce que vous avez saisi depuis sera retiré de LifeOS. Une sauvegarde est faite juste avant la restauration : ces données restent récupérables en ligne de commande.`,
  planRefusal: (code) =>
    PLAN_REFUSALS[code] ?? "Cette version ne peut pas être installée d’ici.",
  planUpdate: (version, installed) =>
    `LifeOS sauvegarde la base de données, installe la ${version}, vérifie qu’elle fonctionne bien et revient tout seul à la ${installed} si ce n’est pas le cas.`,
  planNothingMigrated: (version) =>
    `La base de données n’a pas changé de forme depuis la ${version} : aucune sauvegarde à restaurer. Une sauvegarde est faite d’abord.`,
  releasesState: {
    noToken:
      "Les versions publiées ne peuvent pas être lues : aucun jeton n’est enregistré. Saisissez-en un sous Jetons.",
    notConfigured:
      "Cette version ne connaît pas son dépôt et ne peut donc pas lire les versions publiées.",
    unreachable: () =>
      "Les versions publiées ne peuvent pas être lues pour l’instant.",
    refused: () =>
      "GitHub a refusé le jeton des versions. Saisissez-en un nouveau sous Jetons.",
  },
  updaterState: {
    notConfigured:
      "Ce LifeOS n’a pas de service de mise à jour : les versions s’installent en ligne de commande.",
    unreachable:
      "Le service de mise à jour ne répond pas : rien ne peut être installé pour l’instant. L’état du système indique quoi faire.",
  },
  stateWords: {
    running: "En cours",
    succeeded: "Installée",
    "not-applied": "Non installée",
    "rolled-back": "Retour en arrière",
    failed: "Demande votre attention",
  },
  restoreStateWords: {
    running: "En cours",
    succeeded: "Annulé",
    "not-applied": "Non annulé",
    "rolled-back": "Non annulé",
    failed: "Demande votre attention",
  },
  triggerWords: {
    user: "depuis LifeOS",
    automatic: "automatiquement",
    "command-line": "en ligne de commande",
  },
  undoHistoryTitle: "Annulation du nouveau départ",
  versions: {
    relations: {
      newer: "Plus récente",
      installed: "Installée",
      older: "Plus ancienne",
    },
    prerelease: "Préversion",
    automaticTitle: "Mises à jour automatiques",
    automaticDescription:
      "Si elles sont activées, LifeOS installe chaque nouvelle version la nuit, après la sauvegarde quotidienne. Une version qui a échoué n’est jamais retentée toute seule.",
    automaticLabel: "Installer les nouvelles versions automatiquement",
    turnOn: "Activer les mises à jour automatiques",
    turnOff: "Désactiver les mises à jour automatiques",
    tokensTitle: "Jetons",
    tokensDescription:
      "Le jeton des versions permet de lire les versions publiées ; il est gardé sur le serveur et n’est plus jamais affiché. Le jeton du registre reste sur le serveur ; saisissez sa date d’expiration pour être prévenu 30 jours avant.",
    releasesTokenSet: "Jeton des versions enregistré",
    noReleasesToken: "Aucun jeton des versions",
    expiresOn: (day) => `Expire le ${day}`,
    replaceReleasesToken: "Remplacer le jeton des versions",
    releasesToken: "Jeton des versions",
    releasesTokenHint:
      "Un jeton à accès restreint qui commence par github_pat_ (docs/operations/github-setup.md, étape 8).",
    saveToken: "Enregistrer le jeton",
    removeToken: "Le supprimer",
    registryExpiry: "Le jeton du registre expire le",
    notEntered: "Pas encore saisie.",
    entered: (day) => `Saisie : ${day}.`,
    saveDate: "Enregistrer la date",
    forgetDate: "Oublier la date",
    saveReleasesToken: "Enregistrer le jeton des versions",
    removeReleasesToken: "Supprimer le jeton des versions",
    saveExpiry: "Enregistrer la date d’expiration",
    installedTitle: "Version installée",
    lastChange: (change, state) =>
      `Dernier changement : ${change}, ${state.toLowerCase()}`,
    title: "Versions",
    description:
      "Toutes les versions publiées, de la plus récente à la plus ancienne. Installez-en une plus récente ou revenez à une plus ancienne.",
    showPrereleases: "Afficher les préversions",
    hiddenPrereleases: (hidden) =>
      `${count(hidden, { one: "préversion est masquée", several: "préversions sont masquées" })}.`,
    historyTitle: "Historique",
    historyDescription:
      "Toutes les mises à jour et tous les retours en arrière, du plus récent au plus ancien.",
    noHistory: "Aucune mise à jour ni retour en arrière pour l’instant.",
  },
  dialogs: {
    available: (version) => `LifeOS ${version} est disponible`,
    installedOverline: (version) => `Installée : ${version}`,
    skip: "Ignorer cette version",
    later: "Plus tard",
    updateNow: "Mettre à jour",
    published: (day) => `Publiée le ${day}`,
    installHint: (installed, version) =>
      `LifeOS sauvegarde d’abord la base de données et revient tout seul à la ${installed} si la ${version} ne démarre pas.`,
    automaticUpdate: "Mise à jour automatique",
    update: "Mise à jour",
    ok: "OK",
    notesUnreadable:
      "Les notes de cette version ne peuvent pas être lues pour l’instant.",
    whatHappened: "Ce qui s’est passé",
    didNotStart: "La nouvelle version n’a pas démarré.",
    goBackToLifeOs: (version) => `Revenir à LifeOS ${version}`,
    installLifeOs: (version) => `Installer LifeOS ${version}`,
    lookingAtPlan: "Examen de ce que demande cette installation…",
    restoreAndGoBack: "Restaurer la sauvegarde et revenir",
    reload: "Recharger LifeOS",
    elapsed: "Temps écoulé",
    restarting: "LifeOS redémarre. Cette page se reconnecte toute seule.",
    done: "Terminé",
    keepOpen: (summary) =>
      `${summary} Vous pouvez garder cette page ouverte ou y revenir plus tard.`,
    detailsTitle: "Détails de l’opération",
    detailsUnreadable: "Les détails ne peuvent pas être lus pour l’instant.",
    took: (time) => `Durée : ${time}`,
    backupBefore: (name) => `Sauvegarde faite avant : ${name}`,
    backupRestored: (name) => `Sauvegarde restaurée : ${name}`,
    logs: "Journaux",
    noNotes: "Cette version n’a pas de notes.",
    showAllNotes: (items) => `Tout afficher (${String(items)})`,
    showLess: "Afficher moins",
  },
  status: {
    summary: "Résumé",
    checks: "Vérifications",
    checksLabel: "Vérifications, les problèmes d’abord",
    eachService: "Chaque service",
    checkedAt: (moment) => `Vérifié le ${moment}`,
    checkAgain: "Vérifier à nouveau",
    serviceDone: (service) => `${service} : terminé`,
    serviceStopped: (service, exitCode) =>
      `${service} : arrêté avec le code de sortie ${exitCode}`,
    serviceState: (service, state, health) =>
      health === null
        ? `${service} : ${stateWord(state)}`
        : `${service} : ${stateWord(state)}, ${stateWord(health)}`,
    services: "Services",
    servicesUnknown:
      "Les services ne peuvent pas être lus tant que le service de mise à jour ne répond pas.",
    servicesFailing: (services) => `${services.join(" ; ")}.`,
    servicesRun: (services) =>
      `Les ${String(services)} services fonctionnent normalement.`,
    servicesAction:
      "Regardez les détails de la dernière opération dans Versions. Si un service reste arrêté, redémarrez LifeOS en ligne de commande (guide d’exploitation).",
    database: "Base de données",
    databaseAnswers: "La base de données répond.",
    databaseSilent: "La base de données ne répond pas.",
    databaseAction:
      "Redémarrez LifeOS en ligne de commande (guide d’exploitation).",
    lastBackup: "Dernière sauvegarde",
    noBackup: "Aucune sauvegarde n’a encore été faite.",
    noBackupAction:
      "Faites-en une en ligne de commande (guide d’exploitation).",
    backup: (moment, ago, kind, size) =>
      `${moment} (${ago}), ${kind}, ${size}.`,
    staleBackupAction:
      "La dernière sauvegarde date de plus de 36 heures : vérifiez le service de sauvegarde (guide d’exploitation).",
    lastOperation: "Dernière mise à jour ou dernier retour",
    noOperation: "Aucune mise à jour ni retour en arrière pour l’instant.",
    operationAction:
      "Ouvrez-la dans Versions pour voir ses étapes et ses journaux.",
    undone: (moment) => `Le nouveau départ a été annulé le ${moment}.`,
    undoing: "Le nouveau départ est en cours d’annulation.",
    undoFailed: (moment, reason) =>
      `Annulation du nouveau départ, ${moment} : ${reason}`,
    didNotSucceed: "elle n’a pas abouti",
    installedOn: (version, moment, note) =>
      [`LifeOS ${version} a été installé le ${moment}.`, note ?? ""]
        .join(" ")
        .trim(),
    beingInstalled: (version) =>
      `LifeOS ${version} est en cours d’installation.`,
    updateFailed: (version, moment, reason) =>
      `${version}, ${moment} : ${reason}`,
    dataDisk: "Espace libre des données de LifeOS",
    dataDiskUnknown: "L’espace libre du disque de LifeOS n’a pas pu être lu.",
    dataDiskSpace: (space) =>
      `${space} sur le disque des données de LifeOS, qui contient aussi les images de Docker.`,
    dataDiskRefused:
      "Les mises à jour sont refusées sous 3 Go libres. Supprimez les images des anciennes versions (guide d’exploitation).",
    dataDiskWarning:
      "L’espace commence à manquer : supprimez bientôt les images des anciennes versions (guide d’exploitation).",
    shareDisk: "Espace libre du partage",
    filesNotSetUp: "Les fichiers ne sont pas configurés sur ce serveur.",
    shareDiskUnknown: "L’espace libre du partage n’a pas pu être lu.",
    shareDiskSpace: (space) => `${space} sur le partage des fichiers.`,
    shareDiskAction:
      "Libérez de l’espace sur le partage, par exemple en vidant la corbeille des fichiers.",
    updater: "Service de mise à jour",
    updaterStates: {
      reachable: "Le service de mise à jour répond.",
      unreachable: "Le service de mise à jour ne répond pas.",
      "not-configured": "Ce LifeOS n’a pas de service de mise à jour.",
    },
    updaterAction:
      "Redémarrez LifeOS en ligne de commande ; le service de mise à jour démarre avec lui (guide d’exploitation).",
    releases: "Versions publiées",
    releasesChecked: (ago) => ` Vérification : ${ago}.`,
    releasesReadable: (checked) => `Les versions publiées sont lues.${checked}`,
    releasesNoToken:
      "Les versions publiées ne peuvent pas être lues : aucun jeton n’est enregistré.",
    releasesNotConfigured: "Cette version ne connaît pas son dépôt.",
    releasesUnreachable: (_detail, checked) =>
      `GitHub est injoignable.${checked}`,
    releasesRefused: () => "GitHub a refusé le jeton des versions.",
    enterReleasesToken:
      "Saisissez un jeton des versions dans Versions (github-setup.md explique comment le créer).",
    renewReleasesToken:
      "Créez un nouveau jeton des versions (github-setup.md) et saisissez-le dans Versions.",
    expiryUnknown: "Sa date d’expiration n’est pas connue.",
    expiry: (daysLeft, day) => `Il ${daysLeft} (${day}).`,
    releasesToken: "Jeton des versions",
    noReleasesToken: "Aucun jeton des versions n’est enregistré.",
    registryToken: "Jeton du registre",
    registryRefused:
      "Le registre a refusé le dernier téléchargement d’une version.",
    registryRefusedAction:
      "Renouvelez le jeton du registre sur le serveur (guide d’exploitation), puis saisissez sa nouvelle date d’expiration dans Versions.",
    registryUnknown:
      "Sa date d’expiration n’est pas connue : saisissez-la dans Versions pour être prévenu à temps.",
    renewRegistryToken:
      "Renouvelez le jeton du registre sur le serveur (guide d’exploitation), puis saisissez sa nouvelle date d’expiration dans Versions.",
    lastFreshStart: "Dernier nouveau départ",
    problems: (problems) =>
      `${count(problems, { one: "problème demande", several: "problèmes demandent" })} votre attention`,
    warnings: (warnings) =>
      `Tout fonctionne, avec ${count(warnings, { one: "point", several: "points" })} à surveiller`,
    fine: "Tout va bien",
  },
};
