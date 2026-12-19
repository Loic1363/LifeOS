import type { Messages } from "../en";

const API_ERRORS: Readonly<Record<string, string>> = {
  validation_failed: "Cette demande n’est pas valide.",
  not_found: "Cet élément n’existe plus.",
  conflict: "Cet élément existe déjà ou a changé entre-temps.",
  catalog_unavailable: "Le catalogue est injoignable pour l’instant.",
  dictionary_unavailable: "Le dictionnaire est injoignable pour l’instant.",
  files_locked: "Les fichiers sont verrouillés.",
  wrong_password: "Le mot de passe est incorrect.",
  too_many_attempts:
    "Trop de mots de passe incorrects. Réessayez un peu plus tard.",
  local_only:
    "Définissez le mot de passe des fichiers sur l’ordinateur qui héberge LifeOS.",
  files_not_set_up: "Les fichiers ne sont pas configurés.",
  files_unreachable: "Le disque est injoignable.",
  too_large: "Ce fichier est trop volumineux.",
  no_space: "Il n’y a plus assez d’espace libre.",
  password_not_set:
    "Définissez d’abord le mot de passe des fichiers : il protège les mises à jour et leurs réglages.",
  update_in_progress:
    "LifeOS est déjà occupé par une mise à jour ou une restauration. Attendez qu’elle se termine, puis recommencez.",
  updater_unavailable:
    "Le service de mise à jour ne répond pas. L’état du système indique quoi faire.",
  update_refused: "Cette mise à jour a été refusée.",
  releases_unavailable:
    "Les versions publiées ne peuvent pas être lues pour l’instant.",
  reset_refused: "Le nouveau départ a été refusé : rien n’a été remis à zéro.",
  internal_error: "Un problème est survenu.",
};

export const common: Messages["common"] = {
  loading: "Chargement…",
  serverSilent: "Le serveur n’a pas répondu. Réessayez plus tard.",
  retry: "Réessayer",
  tryAgain: "Réessayer",
  cancel: "Annuler",
  close: "Fermer",
  done: "Terminé",
  save: "Enregistrer",
  details: "Détails",
  notSet: "Non défini",
  saving: "Enregistrement…",
  saved: "Enregistré",
  saveFailed: "Échec de l’enregistrement",
  changesSaveAutomatically: "Enregistrement automatique",
  somethingWentWrong: "Un problème est survenu.",
  refusedValue: () => "Cette valeur n’est pas acceptée.",
  labelled: (label, value) => `${label} : ${value}`,
  apiError: (code) => API_ERRORS[code] ?? "Un problème est survenu.",
  areas: {
    body: "Corps",
    sleep: "Sommeil",
    activity: "Activité",
    heart: "Cœur",
    drinks: "Boissons",
    social: "Vie sociale",
    learning: "Apprentissage",
    gym: "Gym",
  },
};
