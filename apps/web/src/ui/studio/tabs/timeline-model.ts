export type TimelineKind = "past" | "now" | "ahead" | "goal";

export interface TimelineRow {
  readonly key: string;
  readonly label: string;
  readonly date: string;
  readonly value: string;
  readonly kind: TimelineKind;
}
