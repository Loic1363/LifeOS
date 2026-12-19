import { toolsOf } from "../../language-tools";
import type { Messages } from "../en";

const { count } = toolsOf("fr");

export const profile: Messages["profile"] = {
  title: "Profil",
  closePanel: "Fermer le panneau du profil",
  photo: "Photo",
  photoFile: "Fichier de la photo",
  yourPhoto: "Votre photo",
  uploadPhoto: "Ajouter une photo",
  changePhoto: "Changer la photo",
  removePhoto: "Supprimer la photo",
  photoNote: "Recadrée en carré à partir du centre.",
  photoNotChanged: "La photo n’a pas pu être changée.",
  photoNotRemoved: "La photo n’a pas pu être supprimée.",
  imageProblems: {
    unreadable: "Ce fichier n’est pas une image lisible.",
    tooLarge: "La photo dépasse encore 2 Mo une fois réduite.",
  },
  displayName: "Nom affiché",
  displayNameHint: "Visible dans la barre du haut",
  birthDate: "Date de naissance",
  height: "Taille",
  optional: "Facultatif",
  age: "Âge",
  ageWithoutBirthDate: "Affiché dès qu’une date de naissance est saisie",
  yearsOld: (years) => count(years, { one: "an", several: "ans" }),
  nameMissing: "Saisissez un nom",
  birthDateInFuture: "Doit être aujourd’hui ou avant",
  birthDateTooEarly: "Doit être en 1900 ou après",
  heightOutOfRange: (lowest, highest) =>
    `Entre ${String(lowest)} et ${String(highest)} cm`,
};
