export type ValueTone = "better" | "worse" | "even";

export interface TonedLine {
  readonly before?: string | undefined;
  readonly lead: string;
  readonly tone: ValueTone;
  readonly rest: string;
}
