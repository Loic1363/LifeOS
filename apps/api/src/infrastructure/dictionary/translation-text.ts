import type { TranslationOutcome } from "../../application/learning/dictionary.js";

const ENTITIES: Readonly<Record<string, string>> = {
  "&amp;": "&",
  "&apos;": "'",
  "&#39;": "'",
  "&quot;": '"',
  "&lt;": "<",
  "&gt;": ">",
};

const ENTITY = /&(amp|apos|#39|quot|lt|gt);/g;

export function decodeEntities(text: string): string {
  return text.replace(ENTITY, (entity) => ENTITIES[entity] ?? entity);
}

export function worstOutcome(
  outcomes: readonly TranslationOutcome[],
): TranslationOutcome {
  if (outcomes.includes("allowance_used_up")) {
    return "allowance_used_up";
  }
  return outcomes.includes("unavailable") ? "unavailable" : "complete";
}
