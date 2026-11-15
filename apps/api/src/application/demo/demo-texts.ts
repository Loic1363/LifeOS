export interface DemoOutingText {
  readonly description: string;
  readonly people: readonly string[];
}

export const DEMO_EVENINGS: readonly DemoOutingText[] = [
  {
    description: "Drinks with Mathis at Le Petit Comptoir",
    people: ["Mathis"],
  },
  {
    description: "Birthday of Elodie at Brasserie des Halles",
    people: ["Elodie"],
  },
  {
    description: "Quiz night with Thibaut at The Copper Owl",
    people: ["Thibaut"],
  },
  {
    description: "Dinner with Ines and Noah at Chez Marcel",
    people: ["Ines", "Noah"],
  },
  { description: "Concert at La Grange Bleue with Romain", people: ["Romain"] },
  {
    description: "Football match at Café du Stade with Lucas",
    people: ["Lucas"],
  },
  { description: "After-work with the team at L'Atelier 42", people: [] },
  { description: "Tapas with Clara at Casa Lumbre", people: ["Clara"] },
  { description: "Board games at Maxime's place", people: ["Maxime"] },
  {
    description: "Housewarming at Julie and Sacha's",
    people: ["Julie", "Sacha"],
  },
  { description: "Jazz evening at Le Zinc Doré with Hugo", people: ["Hugo"] },
  { description: "Pub crawl in the old town with Arthur", people: ["Arthur"] },
  { description: "Dinner at Trattoria Ventura with Lea", people: ["Lea"] },
  { description: "Darts at The Rusty Anchor with Victor", people: ["Victor"] },
  { description: "Wine bar Le Cep with Camille", people: ["Camille"] },
  {
    description: "Karaoke at Studio Nova with Manon and Theo",
    people: ["Manon", "Theo"],
  },
  { description: "Barbecue at Antoine's garden", people: ["Antoine"] },
  { description: "Cinema then drinks at Le Rideau with Zoe", people: ["Zoe"] },
];

export const DEMO_DAYTIME_OUTINGS: readonly DemoOutingText[] = [
  { description: "Shopping at Rive Gauche", people: ["Romain"] },
  { description: "Lunch at Le Bistrot du Parc", people: ["Sarah"] },
  { description: "Coffee at Café Lumière", people: ["Clara"] },
  { description: "Climbing at Bloc Nord", people: ["Romain", "Lucas"] },
  { description: "Flea market in the old town", people: ["Sarah", "Romain"] },
  { description: "Museum of fine arts", people: ["Ines"] },
  { description: "Brunch at Maison Colette", people: ["Clara", "Sarah"] },
  { description: "Date at the botanical garden", people: [] },
  { description: "Walk along the canal", people: ["Romain"] },
  { description: "Bookshop and tea at Le Marque-Page", people: [] },
];

export const DEMO_EVENING_DESCRIPTIONS: readonly string[] = DEMO_EVENINGS.map(
  (evening) => evening.description,
);

export const DEMO_MEMOS: readonly string[] = [
  "Slept badly, too warm in the bedroom.",
  "Good run along the canal this morning.",
  "Long day at work, skipped lunch.",
  "Felt light and focused all afternoon.",
  "Rainy day, stayed in and cooked soup.",
  "Back a bit stiff after the gym.",
  "Great talk with Mathis about the trip.",
  "Tried the new bakery near the station.",
  "Headache in the evening, early night.",
  "Walked to work for the first time.",
  "Visited my parents for lunch.",
  "Too much screen time, read a book instead.",
  "First run without stopping for 5 km.",
  "Busy weekend ahead, keeping it calm.",
  "Meal prep for the whole week done.",
  "Knee feels better after the rest day.",
  "Bought new running shoes.",
];
