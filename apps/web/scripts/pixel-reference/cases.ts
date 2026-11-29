import type {
  BadgeTier,
  ExploredBadgeCategory,
} from "../../src/ui/pixel/badges.ts";
import type {
  CharacterAnimation,
  CharacterTraits,
  StageNumber,
  TraitLevel,
} from "../../src/ui/pixel/character.ts";
import type { PictogramFamily } from "../../src/ui/pixel/pictograms.ts";

export const REFERENCE_STAGES: readonly StageNumber[] = [1, 2, 3, 4, 5, 6, 7];
export const REFERENCE_LOOP_FRAMES = 8;

export const REFERENCE_CATEGORIES: readonly ExploredBadgeCategory[] = [
  "running",
  "sleep",
  "weight",
  "gym",
  "learning",
  "social",
  "drinks",
  "logging",
];

export const REFERENCE_TIERS: readonly BadgeTier[] = [
  "bronze",
  "silver",
  "gold",
  "platinum",
  "diamond",
];

export type ReferenceCase =
  | {
      readonly kind: "character" | "cell" | "bare-cell" | "scene-cell";
      readonly stage: StageNumber;
      readonly traits: CharacterTraits;
      readonly animation: CharacterAnimation;
      readonly frame: number;
    }
  | { readonly kind: "prop"; readonly stage: StageNumber }
  | { readonly kind: "scene"; readonly stage: StageNumber }
  | {
      readonly kind: "badge";
      readonly category: ExploredBadgeCategory;
      readonly tier: BadgeTier;
      readonly locked: boolean;
    };

export const DRAFT_FAMILIES: Readonly<
  Record<ExploredBadgeCategory, PictogramFamily>
> = {
  running: "running-distance",
  sleep: "nights",
  weight: "kilograms-lost",
  gym: "gym-sessions",
  learning: "days-logged",
  social: "days-logged",
  drinks: "alcohol-free-days",
  logging: "days-logged",
};

const LEVELS: readonly TraitLevel[] = [0, 1, 2];

export const PRESETS: Readonly<Record<string, CharacterTraits>> = {
  bad: { sleep: 0, weight: 0, activity: 0, social: 0, gym: 0, learning: 0 },
  average: { sleep: 1, weight: 1, activity: 1, social: 1, gym: 1, learning: 1 },
  great: { sleep: 2, weight: 2, activity: 2, social: 2, gym: 2, learning: 1 },
};

const frames = (count: number): readonly number[] =>
  Array.from({ length: count }, (_, frame) => frame);

function restingCombinations(stage: StageNumber): ReferenceCase[] {
  const cases: ReferenceCase[] = [];
  for (const sleep of LEVELS) {
    for (const weight of LEVELS) {
      for (const social of LEVELS) {
        for (const gym of LEVELS) {
          for (const learning of [0, 1] as const) {
            cases.push({
              kind: "character",
              stage,
              traits: { sleep, weight, activity: 1, social, gym, learning },
              animation: "idle",
              frame: 0,
            });
          }
        }
      }
    }
  }
  return cases;
}

function animatedCases(stage: StageNumber): ReferenceCase[] {
  return Object.values(PRESETS).flatMap((preset) => [
    ...frames(REFERENCE_LOOP_FRAMES).map((frame): ReferenceCase => ({
      kind: "character",
      stage,
      traits: preset,
      animation: "idle",
      frame,
    })),
    ...LEVELS.flatMap((activity) =>
      frames(REFERENCE_LOOP_FRAMES).map((frame): ReferenceCase => ({
        kind: "character",
        stage,
        traits: { ...preset, activity },
        animation: "walk",
        frame,
      })),
    ),
  ]);
}

function composedCases(stage: StageNumber): ReferenceCase[] {
  const traits = PRESETS["average"];
  if (traits === undefined) {
    return [];
  }
  const kinds = ["cell", "bare-cell", "scene-cell"] as const;
  const animations = ["idle", "walk"] as const;
  return [
    { kind: "prop", stage },
    { kind: "scene", stage },
    ...kinds.flatMap((kind) =>
      animations.map((animation): ReferenceCase => ({
        kind,
        stage,
        traits,
        animation,
        frame: 2,
      })),
    ),
  ];
}

function badgeCases(): ReferenceCase[] {
  return REFERENCE_CATEGORIES.flatMap((category) =>
    REFERENCE_TIERS.flatMap((tier) =>
      [false, true].map((locked): ReferenceCase => ({
        kind: "badge",
        category,
        tier,
        locked,
      })),
    ),
  );
}

export function referenceCases(): readonly ReferenceCase[] {
  return [
    ...REFERENCE_STAGES.flatMap((stage) => [
      ...restingCombinations(stage),
      ...animatedCases(stage),
      ...composedCases(stage),
    ]),
    ...badgeCases(),
  ];
}

function traitsKey(traits: CharacterTraits): string {
  return [
    traits.sleep,
    traits.weight,
    traits.activity,
    traits.social,
    traits.gym,
    traits.learning,
  ].join("");
}

export function caseKey(reference: ReferenceCase): string {
  switch (reference.kind) {
    case "prop":
    case "scene":
      return `${reference.kind} ${String(reference.stage)}`;
    case "badge":
      return `badge ${reference.category} ${reference.tier}${reference.locked ? " locked" : ""}`;
    default:
      return `${reference.kind} ${String(reference.stage)} ${traitsKey(reference.traits)} ${reference.animation} ${String(reference.frame)}`;
  }
}
