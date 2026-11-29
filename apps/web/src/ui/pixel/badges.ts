import { type PixelColor, PixelGrid, PixelMask } from "./grid";
import {
  type Pictogram,
  type PictogramFamily,
  pictogramOf,
} from "./pictograms";

export const BADGE_CELL = 32;

export const EXPLORED_BADGE_CATEGORIES = [
  "running",
  "sleep",
  "weight",
  "gym",
  "learning",
  "social",
  "drinks",
  "logging",
] as const;

export type ExploredBadgeCategory = (typeof EXPLORED_BADGE_CATEGORIES)[number];

export const BADGE_CATEGORIES = [
  ...EXPLORED_BADGE_CATEGORIES,
  "plans",
] as const;

export type BadgeCategory = (typeof BADGE_CATEGORIES)[number];

export const BADGE_TIERS = [
  "bronze",
  "silver",
  "gold",
  "platinum",
  "diamond",
] as const;

export type BadgeTier = (typeof BADGE_TIERS)[number];

export type BadgeShape =
  | "circle"
  | "arch"
  | "trapezoid"
  | "octagon"
  | "bookmark"
  | "diamond"
  | "cap"
  | "square"
  | "shield";

interface CategoryLook {
  readonly shape: BadgeShape;
  readonly color: PixelColor;
}

export const BADGE_LOOKS: Readonly<Record<BadgeCategory, CategoryLook>> = {
  running: { shape: "circle", color: "activity" },
  sleep: { shape: "arch", color: "sleep" },
  weight: { shape: "trapezoid", color: "body" },
  gym: { shape: "octagon", color: "gym" },
  learning: { shape: "bookmark", color: "learning" },
  social: { shape: "diamond", color: "social" },
  drinks: { shape: "cap", color: "drinks" },
  logging: { shape: "square", color: "ink" },
  plans: { shape: "shield", color: "dark" },
};

export const FAMILY_CATEGORIES: Readonly<
  Record<PictogramFamily, readonly BadgeCategory[]>
> = {
  "running-distance": ["running"],
  "longest-run": ["running"],
  runs: ["running"],
  "running-best-period": ["running"],
  "running-climb": ["running"],
  nights: ["sleep"],
  "nights-in-a-row": ["sleep"],
  "best-sleep-score": ["sleep"],
  "deep-sleep": ["sleep"],
  "kilograms-lost": ["weight"],
  "weigh-ins": ["weight"],
  "weigh-ins-in-a-row": ["weight"],
  "gym-sessions": ["gym"],
  "load-lifted": ["gym"],
  repetitions: ["gym"],
  "best-set": ["gym"],
  episodes: ["learning"],
  "pages-read": ["learning"],
  "words-learned": ["learning"],
  "books-finished": ["learning"],
  "words-from-one-source": ["learning"],
  "seasons-watched": ["learning"],
  "learning-days-in-a-row": ["learning"],
  outings: ["social"],
  "people-seen": ["social"],
  "outings-in-a-period": ["social"],
  "outings-with-one-person": ["social"],
  "alcohol-free-days": ["drinks"],
  "alcohol-free-days-in-a-row": ["drinks"],
  "alcohol-free-periods": ["drinks"],
  "water-days": ["drinks"],
  "days-logged": ["logging"],
  "days-logged-in-a-row": ["logging"],
  "best-evolution-score": ["logging"],
  "weeks-at-target": EXPLORED_BADGE_CATEGORIES,
  "weeks-at-target-in-a-row": EXPLORED_BADGE_CATEGORIES,
  "plan-occurrences-done": ["plans"],
  "plan-occurrences-in-a-row": ["plans"],
  "plan-goals-reached": ["plans"],
};

const CENTER = 15.5;
const CAP_TEETH = 12;
const GOLD_RANK = 2;
const PLATINUM_RANK = 3;
const DIAMOND_RANK = 4;
const SHIELD_SHOULDER = 17;
const SHIELD_TAPER = 1.05;

const SHAPES: Readonly<Record<BadgeShape, (x: number, y: number) => boolean>> =
  {
    circle: (x, y) => (x - CENTER) ** 2 + (y - CENTER) ** 2 <= 10.2 ** 2,
    arch: (x, y) =>
      y <= 15
        ? (x - CENTER) ** 2 + (y - 15.5) ** 2 <= 10.2 ** 2
        : x >= 6 && x <= 25 && y <= 25 && !(y === 25 && (x === 6 || x === 25)),
    trapezoid: (x, y) =>
      y >= 6 &&
      y <= 25 &&
      Math.abs(x - CENTER) <= 5.5 + ((y - 6) * 4.5) / 19 &&
      !(y === 6 && Math.abs(x - CENTER) > 4.5),
    octagon: (x, y) =>
      x >= 6 &&
      x <= 25 &&
      y >= 6 &&
      y <= 25 &&
      Math.abs(x - CENTER) + Math.abs(y - CENTER) <= 14.5,
    bookmark: (x, y) =>
      x >= 7 &&
      x <= 24 &&
      y >= 6 &&
      y <= 26 &&
      y <= 21.5 + Math.abs(x - CENTER) * 0.6,
    diamond: (x, y) => Math.abs(x - CENTER) + Math.abs(y - CENTER) <= 11,
    cap: (x, y) => {
      if ((x - CENTER) ** 2 + (y - CENTER) ** 2 <= 8.6 ** 2) {
        return true;
      }
      for (let tooth = 0; tooth < CAP_TEETH; tooth++) {
        const angle = (tooth * Math.PI) / 6 + Math.PI / 12;
        if (
          (x - CENTER - 9.2 * Math.cos(angle)) ** 2 +
            (y - CENTER - 9.2 * Math.sin(angle)) ** 2 <=
          1.9 ** 2
        ) {
          return true;
        }
      }
      return false;
    },
    square: (x, y) =>
      x >= 6 &&
      x <= 25 &&
      y >= 6 &&
      y <= 25 &&
      !(
        (x < 8 || x > 23) &&
        (y < 8 || y > 23) &&
        Math.abs(x - CENTER) + Math.abs(y - CENTER) > 17.5
      ),
    shield: (x, y) =>
      y >= 6 &&
      y <= 26 &&
      Math.abs(x - CENTER) <=
        9.5 - Math.max(0, y - SHIELD_SHOULDER) * SHIELD_TAPER &&
      !(y === 6 && Math.abs(x - CENTER) > 8.5),
  };

const RIBBON_NOTCH: readonly (readonly [number, number])[] = [
  [13, 30],
  [14, 30],
  [15, 30],
  [16, 30],
  [17, 30],
  [18, 30],
  [14, 29],
  [15, 29],
  [16, 29],
  [17, 29],
  [15, 28],
  [16, 28],
];

const LAUREL_STEM: readonly number[] = [
  5, 4, 4, 3, 3, 3, 2, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5,
];

const GEM: readonly string[] = ["..K..", ".KWK.", "KWWSK", ".KSK.", "..K.."];

function shapeMask(shape: BadgeShape): PixelMask {
  const mask = new PixelMask(BADGE_CELL, BADGE_CELL);
  for (let y = 0; y < BADGE_CELL; y++) {
    for (let x = 0; x < BADGE_CELL; x++) {
      if (SHAPES[shape](x, y)) {
        mask.add(x, y);
      }
    }
  }
  return mask;
}

function erode(mask: PixelMask): PixelMask {
  const eroded = new PixelMask(mask.width, mask.height);
  mask.each((x, y) => {
    if (
      mask.has(x + 1, y) &&
      mask.has(x - 1, y) &&
      mask.has(x, y + 1) &&
      mask.has(x, y - 1)
    ) {
      eroded.add(x, y);
    }
  });
  return eroded;
}

export function fadedColor(color: PixelColor): PixelColor {
  switch (color) {
    case "ink":
    case "dark":
      return "shade";
    case "shade":
      return "tone";
    case "paper":
      return "paper";
    case "mist":
      return "mist";
    case "tone":
      return "mist";
    default:
      return "tone";
  }
}

function faded(grid: PixelGrid, locked: boolean): PixelGrid {
  return locked ? grid.recolored(fadedColor) : grid;
}

export function tierRank(tier: BadgeTier): number {
  return BADGE_TIERS.indexOf(tier);
}

export function drawBadgeFrame(
  category: BadgeCategory,
  tier: BadgeTier,
  locked = false,
): PixelGrid {
  const rank = tierRank(tier);
  const grid = new PixelGrid(BADGE_CELL, BADGE_CELL);
  grid.layer = "frame";
  const body = shapeMask(BADGE_LOOKS[category].shape);
  const inner = erode(body);
  const innermost = erode(inner);

  if (rank >= GOLD_RANK) {
    const tail = new PixelMask(BADGE_CELL, BADGE_CELL).rect(11, 20, 10, 11);
    for (const [x, y] of RIBBON_NOTCH) {
      tail.remove(x, y);
    }
    grid.stamp(tail, "tone");
  }
  if (rank >= PLATINUM_RANK) {
    for (const side of [-1, 1]) {
      const mirrored = (x: number): number => (side < 0 ? x : 31 - x);
      LAUREL_STEM.forEach((x, index) => {
        const y = 26 - index;
        grid.set(mirrored(x), y, "ink");
        if (index % 3 === 2 && index < 17) {
          grid
            .set(mirrored(x - 1), y, "ink")
            .set(mirrored(x - 2), y, "ink")
            .set(mirrored(x - 1), y - 1, "ink")
            .set(mirrored(x - 2), y - 1, "ink");
        }
      });
    }
  }

  grid.stamp(body, "paper");
  if (rank >= GOLD_RANK) {
    body.each((x, y) => {
      if (!inner.has(x, y)) {
        grid.set(x, y, rank >= DIAMOND_RANK ? "ink" : "shade");
      }
    });
  }
  if (rank >= 1) {
    inner.each((x, y) => {
      if (!innermost.has(x, y)) {
        grid.set(x, y, "ink");
      }
    });
  }
  if (rank >= DIAMOND_RANK) {
    grid.art(GEM, { K: "ink", W: "paper", S: "shade" }, 13, 1);
  }
  return faded(grid, locked);
}

function pictogramRow(shape: BadgeShape): number {
  if (shape === "bookmark" || shape === "shield") {
    return -2;
  }
  return shape === "trapezoid" ? 1 : 0;
}

export function drawPictogram(
  category: BadgeCategory,
  pictogram: Pictogram,
  locked = false,
): PixelGrid {
  const { shape, color } = BADGE_LOOKS[category];
  const grid = new PixelGrid(BADGE_CELL, BADGE_CELL);
  grid.layer = "pictogram";
  const width = pictogram[0]?.length ?? 0;
  const height = pictogram.length;
  grid.art(
    pictogram,
    { X: color, o: "ink", K: "ink" },
    Math.round(CENTER - width / 2 + 0.5),
    Math.round(CENTER - height / 2 + 0.5) + pictogramRow(shape),
  );
  return faded(grid, locked);
}

export interface BadgeDrawing {
  readonly category: BadgeCategory;
  readonly tier: BadgeTier;
  readonly family: string;
  readonly locked?: boolean;
}

export function drawBadge(badge: BadgeDrawing): PixelGrid {
  const locked = badge.locked === true;
  return drawBadgeFrame(badge.category, badge.tier, locked).blit(
    drawPictogram(badge.category, pictogramOf(badge.family), locked),
  );
}
