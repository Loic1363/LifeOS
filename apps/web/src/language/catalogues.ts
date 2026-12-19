import type { Language } from "./languages";
import { en, type Messages } from "./messages/en";
import { fr } from "./messages/fr";

const CATALOGUES: Readonly<Record<Language, Messages>> = { en, fr };

export function messagesOf(language: Language): Messages {
  return CATALOGUES[language];
}
