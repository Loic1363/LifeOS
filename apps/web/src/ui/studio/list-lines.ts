export const LIST_VIEW = 24;

export const LIST_STROKE = 1.5;

export type ListLineName = "first" | "second" | "third" | "extra";

export interface ListLine {
  readonly name: ListLineName;
  readonly y: number;
  readonly from: number;
  readonly to: number;
}

const LEFT_END = 4;

export const LIST_LINES: readonly ListLine[] = [
  { name: "first", y: 6, from: LEFT_END, to: 16 },
  { name: "second", y: 11, from: LEFT_END, to: 20 },
  { name: "third", y: 16, from: LEFT_END, to: 18 },
  { name: "extra", y: 21, from: LEFT_END, to: 11 },
];
