import {
  dateWordsOf,
  messagesOf,
  toolsOf,
  type DateWords,
  type Language,
  type LanguageTools,
  type Messages,
} from "../../language";

export interface FormatContext {
  readonly tools: LanguageTools;
  readonly dates: DateWords;
  readonly words: Messages["formats"];
}

export function formatContextOf(language: Language): FormatContext {
  return {
    tools: toolsOf(language),
    dates: dateWordsOf(language),
    words: messagesOf(language).formats,
  };
}

export const ENGLISH = formatContextOf("en");
