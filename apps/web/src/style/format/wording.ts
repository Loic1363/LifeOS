import { messagesOf, type Language, type Messages } from "../../language";
import { formatsOf, type Formats } from "./formats";

export interface Wording {
  readonly language: Language;
  readonly messages: Messages;
  readonly formats: Formats;
}

function createWording(language: Language): Wording {
  return {
    language,
    messages: messagesOf(language),
    formats: formatsOf(language),
  };
}

const WORDINGS: Readonly<Record<Language, Wording>> = {
  en: createWording("en"),
  fr: createWording("fr"),
};

export function wordingOf(language: Language): Wording {
  return WORDINGS[language];
}

export const englishWording = wordingOf("en");
