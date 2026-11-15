import type { CalendarColor } from "@lifeos/contracts";

export interface CalendarColorOption {
  readonly value: CalendarColor;
  readonly label: string;
}

export const CALENDAR_COLOR_OPTIONS: readonly CalendarColorOption[] = [
  { value: "sleep", label: "Violet" },
  { value: "drinks", label: "Blue" },
  { value: "activity", label: "Green" },
  { value: "body", label: "Orange" },
  { value: "social", label: "Pink" },
  { value: "heart", label: "Purple" },
  { value: "neutral", label: "Grey" },
];

export const NEW_CALENDAR_COLOR: CalendarColor = "sleep";
