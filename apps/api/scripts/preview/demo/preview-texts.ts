export const PREVIEW_FRIENDS = [
  "Nora",
  "Tom",
  "Inès",
  "Bram",
  "Sofia",
  "Lucas",
] as const;

export interface PreviewOutingText {
  readonly description: string;
  readonly people: readonly string[];
}

export const PREVIEW_EVENINGS: readonly PreviewOutingText[] = [
  { description: "Drinks at the corner bar", people: ["Tom", "Bram"] },
  { description: "Birthday dinner", people: ["Sofia", "Lucas", "Nora"] },
  { description: "Quiz night", people: ["Tom", "Inès"] },
  { description: "Concert in town", people: ["Bram"] },
  { description: "Dinner with old colleagues", people: ["Lucas"] },
];

export const PREVIEW_DAYTIMES: readonly PreviewOutingText[] = [
  { description: "Market and coffee", people: ["Nora"] },
  { description: "Bike ride along the canal", people: ["Bram"] },
  { description: "Brunch", people: ["Sofia", "Inès"] },
  { description: "Museum visit", people: ["Lucas"] },
  { description: "Flea market", people: ["Tom", "Nora"] },
];

export const PREVIEW_ALCOHOL_FREE_EVENING: PreviewOutingText = {
  description: "Board games at Nora and Tom's",
  people: ["Nora", "Tom"],
};

export const PREVIEW_LONG_HIKE: PreviewOutingText = {
  description: "Coastal hike",
  people: ["Bram", "Sofia"],
};

export const PREVIEW_MEMOS = [
  "Slept badly, long day at work.",
  "Good focus today, finished the report.",
  "Rainy day, stayed in and cooked.",
  "Felt strong on the run.",
  "Tired after the trip, early night.",
  "Called my parents.",
  "Busy but calm day.",
  "Meal prep for the week.",
] as const;
