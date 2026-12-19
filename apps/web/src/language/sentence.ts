export type PillTone = "coral" | "green" | "neutral";

export type PillSign = "streak" | "done" | "night";

export interface SentencePill {
  readonly pill: string;
  readonly tone: PillTone;
  readonly sign?: PillSign;
}

export type SentencePart = string | SentencePill;

export type Sentence = readonly SentencePart[];
