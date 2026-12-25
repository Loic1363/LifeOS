export const PREVIEW_FRIENDS = [
  "Nora",
  "Tom",
  "Inès",
  "Bram",
  "Sofia",
  "Lucas",
  "Emma",
  "Jonas",
  "Lea",
  "Milan",
  "Zara",
] as const;

export const PREVIEW_NEWCOMER = "Maya";

export interface PreviewOutingText {
  readonly description: string;
  readonly people: readonly string[];
}

export const PREVIEW_EVENINGS: readonly PreviewOutingText[] = [
  { description: "Drinks at the corner bar", people: ["Tom", "Bram", "Zara"] },
  { description: "Birthday dinner", people: ["Sofia", "Lucas", "Nora"] },
  { description: "Quiz night", people: ["Tom", "Inès", "Jonas"] },
  { description: "Concert in town", people: ["Bram", "Emma", "Jonas"] },
  {
    description: "Dinner with old colleagues",
    people: ["Lucas", "Milan", "Inès"],
  },
  {
    description: "Late show at the comedy club",
    people: ["Lea", "Zara", "Sofia"],
  },
  {
    description: "Cocktails on the roof terrace",
    people: ["Nora", "Emma", "Lea"],
  },
];

export const PREVIEW_DAYTIMES: readonly PreviewOutingText[] = [
  { description: "Market and coffee", people: ["Nora", "Emma"] },
  { description: "Bike ride along the canal", people: ["Bram", "Jonas"] },
  { description: "Brunch", people: ["Sofia", "Inès"] },
  { description: "Museum visit", people: ["Lucas", "Lea"] },
  { description: "Flea market", people: ["Tom", "Nora"] },
  { description: "Climbing at the boulder hall", people: ["Milan", "Zara"] },
];

export const PREVIEW_ALCOHOL_FREE_EVENING: PreviewOutingText = {
  description: "Board games at Nora and Tom's",
  people: ["Nora", "Tom", "Jonas", "Milan"],
};

export const PREVIEW_LATE_EVENING: PreviewOutingText = {
  description: "Dancing at the harbour club",
  people: ["Zara", "Lea", "Emma"],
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
