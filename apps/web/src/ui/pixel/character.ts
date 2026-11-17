import { type PixelColor, PixelGrid, type PixelLayer, PixelMask } from "./grid";

export const CHARACTER_CELL = 48;
export const GROUND_ROW = 44;
export const FEET_ROW = 43;
export const WALK_FRAMES = 8;
export const IDLE_FRAMES = 8;
export const STAGE_NUMBERS = [1, 2, 3, 4, 5, 6, 7] as const;

export type StageNumber = (typeof STAGE_NUMBERS)[number];
export type TraitLevel = 0 | 1 | 2;
export type LearningLevel = 0 | 1;
export type CharacterAnimation = "idle" | "walk";

export interface CharacterTraits {
  readonly sleep: TraitLevel;
  readonly weight: TraitLevel;
  readonly activity: TraitLevel;
  readonly social: TraitLevel;
  readonly gym: TraitLevel;
  readonly learning: LearningLevel;
}

export interface CharacterPose {
  readonly stage: StageNumber;
  readonly traits: CharacterTraits;
  readonly animation?: CharacterAnimation;
  readonly frame?: number;
}

export const RESTING_TRAITS: CharacterTraits = {
  sleep: 2,
  weight: 1,
  activity: 1,
  social: 1,
  gym: 1,
  learning: 0,
};

const ANKLE_ROW = 41;
const IDLE_BREATH_FRAMES: readonly number[] = [2, 3, 6, 7];
const IDLE_BLINK_FRAME = 5;
const PUFF_STEPS: readonly (number | null)[] = [
  null,
  0,
  1,
  2,
  null,
  null,
  null,
  null,
];

type PerSpeed = readonly [number, number, number];
type Pair = readonly [number, number];

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Head {
  readonly rows: readonly string[];
  readonly eye: Pair;
  readonly mouth: Pair;
  readonly nostril?: Pair;
}

const HEADS = {
  primate: {
    rows: [
      "....KK........",
      "...KKKKKK.....",
      "..KFFFFFFK....",
      ".KFFFFFFFFK...",
      "KKFFFFKKKKKK..",
      "KWKFFWWWWWWK..",
      "KWKFWWWWWWWKK.",
      ".KFFWWWWWWWWWK",
      ".KFFFWWWWWWWWK",
      "..KFFFWWWWWWK.",
      "...KKKKKKKKK..",
    ],
    eye: [8, 5],
    mouth: [10, 9],
    nostril: [12, 7],
  },
  hominid: {
    rows: [
      "....KK.......",
      "...KKKKKK....",
      ".KKFFFFFFKK..",
      ".KFFFFFFFFFK.",
      "KFFFFFFKKKKKK",
      "KFFFFWWWWWWK.",
      "KFFFWWWWWWWK.",
      "KFFFWWWWWWWWK",
      ".KFFWWWWWWWWK",
      ".KFFFWWWWWWK.",
      "..KFFFWWWWK..",
      "...KKKKKKK...",
    ],
    eye: [8, 5],
    mouth: [9, 9],
  },
  shaggy: {
    rows: [
      "....KK.......",
      "...KKKKKKK...",
      ".KKKKKKKKKKK.",
      "KKKKKKKKKKKK.",
      "KKKKKKWWWWKK.",
      "KKKKKWWWWWWK.",
      "KKKKWWWWWWWK.",
      "KKKKWWWWWWWWK",
      "KKKKWWWWWWWWK",
      "KKKWWWWWWWWK.",
      "KKKWWWWWWWWK.",
      "KK.KWWWWWWK..",
      "K...KKKKKK...",
    ],
    eye: [8, 5],
    mouth: [8, 10],
  },
  human: {
    rows: [
      "....KK.......",
      "...KKKKKKK...",
      ".KKKKKKKKKKK.",
      ".KKKKKKKKKKK.",
      "KKKKKKWWWWKK.",
      "KKKKWWWWWWWK.",
      "KKKWWWWWWWWK.",
      "KKKWWWWWWWWWK",
      ".KKWWWWWWWWWK",
      ".KWWWWWWWWWK.",
      ".KWWWWWWWWWK.",
      "..KWWWWWWWK..",
      "...KKKKKKK...",
    ],
    eye: [8, 5],
    mouth: [8, 10],
  },
  modern: {
    rows: [
      "....KK.......",
      "...KKKKKKK...",
      ".KKKKKKKKKKK.",
      ".KKKKKKKKKKK.",
      "KKKKKKWWWWKK.",
      "KKWWWWWWWWWK.",
      "KWWKWWWWWWWK.",
      "KWWKWWWWWWWWK",
      ".KWWWWWWWWWWK",
      ".KWWWWWWWWWK.",
      ".KWWWWWWWWWK.",
      "..KWWWWWWWK..",
      "...KKKKKKK...",
    ],
    eye: [8, 5],
    mouth: [8, 10],
  },
} as const satisfies Record<string, Head>;

type HeadKey = keyof typeof HEADS;
type StageKey =
  "all-fours" | "knuckles" | "stick" | "gather" | "tool" | "bag" | "desk";
type Wear = "fur" | "tunic" | "shirt" | "jumper";

interface StageBase {
  readonly key: StageKey;
  readonly name: string;
  readonly head: HeadKey;
  readonly wear: Wear;
  readonly fur?: "shade" | "tone";
  readonly tail?: boolean;
  readonly lean: number;
  readonly hunch: number;
  readonly open: number;
  readonly torso: number;
  readonly hipX: number;
  readonly thigh: number;
  readonly shin: number;
  readonly crouch: number;
  readonly legW: number;
  readonly footNear: number;
  readonly footFar: number;
  readonly upper: number;
  readonly fore: number;
  readonly headAt: Pair;
  readonly headHunch: Pair;
  readonly headOpen: Pair;
  readonly step: PerSpeed;
  readonly lift: PerSpeed;
  readonly bob: PerSpeed;
}

interface QuadrupedStage extends StageBase {
  readonly quad: true;
  readonly handNear: number;
  readonly handFar: number;
}

interface BipedStage extends StageBase {
  readonly quad: false;
  readonly armFar: Pair;
  readonly farFixed?: boolean;
  readonly armWalk?: Pair;
  readonly swing: PerSpeed;
}

type StageShape = QuadrupedStage | BipedStage;

const STAGE_SHAPES: Readonly<Record<StageNumber, StageShape>> = {
  1: {
    key: "all-fours",
    name: "On all fours",
    head: "primate",
    wear: "fur",
    fur: "shade",
    quad: true,
    tail: true,
    lean: 80,
    hunch: 0,
    open: 0,
    torso: 12,
    hipX: 12,
    thigh: 5.5,
    shin: 5.5,
    crouch: 2,
    legW: 3,
    footNear: 0,
    footFar: 3,
    upper: 6,
    fore: 6.5,
    handNear: 1,
    handFar: 4,
    headAt: [0, -9],
    headHunch: [1, 3],
    headOpen: [-1, -3],
    step: [2, 3, 4],
    lift: [1, 2, 2],
    bob: [0, 0, 1],
  },
  2: {
    key: "knuckles",
    name: "Knuckle-walking",
    head: "primate",
    wear: "fur",
    fur: "shade",
    quad: true,
    lean: 50,
    hunch: 8,
    open: 6,
    torso: 12,
    hipX: 13,
    thigh: 6,
    shin: 6,
    crouch: 2,
    legW: 3,
    footNear: 1,
    footFar: 4,
    upper: 9.5,
    fore: 10,
    handNear: 3,
    handFar: 6,
    headAt: [-1, -10],
    headHunch: [1, 3],
    headOpen: [-1, -2],
    step: [2, 3, 4],
    lift: [1, 2, 2],
    bob: [0, 0, 1],
  },
  3: {
    key: "stick",
    name: "Upright with a stick",
    head: "hominid",
    wear: "fur",
    fur: "tone",
    quad: false,
    lean: 22,
    hunch: 10,
    open: 8,
    torso: 11,
    hipX: 15,
    thigh: 7,
    shin: 6.5,
    crouch: 1.5,
    legW: 3,
    footNear: 0,
    footFar: 3,
    upper: 7,
    fore: 7,
    armFar: [32, 44],
    farFixed: true,
    headAt: [-4, -12],
    headHunch: [1, 2],
    headOpen: [-1, -1],
    step: [2, 4, 5],
    lift: [1, 2, 3],
    bob: [0, 1, 1],
    swing: [8, 16, 24],
  },
  4: {
    key: "gather",
    name: "Gathering fruit",
    head: "hominid",
    wear: "fur",
    fur: "tone",
    quad: false,
    lean: 11,
    hunch: 11,
    open: 7,
    torso: 11,
    hipX: 15,
    thigh: 7,
    shin: 6.5,
    crouch: 0.7,
    legW: 3,
    footNear: -1,
    footFar: 2,
    upper: 6.5,
    fore: 6.5,
    armFar: [70, 50],
    armWalk: [6, 22],
    headAt: [-5, -13],
    headHunch: [1, 2],
    headOpen: [0, -1],
    step: [2, 4, 6],
    lift: [1, 2, 3],
    bob: [0, 1, 1],
    swing: [8, 18, 26],
  },
  5: {
    key: "tool",
    name: "First clothes and a tool",
    head: "shaggy",
    wear: "tunic",
    quad: false,
    lean: 6,
    hunch: 12,
    open: 5,
    torso: 11,
    hipX: 17,
    thigh: 7,
    shin: 6.5,
    crouch: 0.3,
    legW: 3,
    footNear: -1,
    footFar: 2,
    upper: 6,
    fore: 6,
    armFar: [24, 58],
    farFixed: true,
    headAt: [-5, -14],
    headHunch: [1, 2],
    headOpen: [0, -1],
    step: [2, 4, 6],
    lift: [1, 2, 3],
    bob: [0, 1, 1],
    swing: [8, 18, 26],
  },
  6: {
    key: "bag",
    name: "A shirt and a bag",
    head: "human",
    wear: "shirt",
    quad: false,
    lean: 3,
    hunch: 13,
    open: 4,
    torso: 11,
    hipX: 17,
    thigh: 7,
    shin: 6.5,
    crouch: 0.2,
    legW: 3,
    footNear: -1,
    footFar: 2,
    upper: 6,
    fore: 6,
    armFar: [4, 8],
    armWalk: [0, 14],
    headAt: [-5, -14],
    headHunch: [1, 2],
    headOpen: [0, -1],
    step: [2, 4, 6],
    lift: [1, 2, 3],
    bob: [0, 1, 1],
    swing: [8, 18, 28],
  },
  7: {
    key: "desk",
    name: "At a desk with a computer",
    head: "modern",
    wear: "jumper",
    quad: false,
    lean: 1,
    hunch: 14,
    open: 3,
    torso: 11,
    hipX: 14,
    thigh: 7,
    shin: 6.5,
    crouch: 0.2,
    legW: 3,
    footNear: -1,
    footFar: 2,
    upper: 6,
    fore: 6,
    armFar: [48, 44],
    armWalk: [0, 14],
    headAt: [-5, -14],
    headHunch: [1, 2],
    headOpen: [0, -1],
    step: [2, 4, 6],
    lift: [1, 2, 3],
    bob: [0, 1, 1],
    swing: [8, 18, 28],
  },
};

export const STAGE_NAMES: Readonly<Record<StageNumber, string>> = {
  1: STAGE_SHAPES[1].name,
  2: STAGE_SHAPES[2].name,
  3: STAGE_SHAPES[3].name,
  4: STAGE_SHAPES[4].name,
  5: STAGE_SHAPES[5].name,
  6: STAGE_SHAPES[6].name,
  7: STAGE_SHAPES[7].name,
};

const WALK_LEAN: PerSpeed = [0, 2, 5];
const DEFAULT_ARM_WALK: Pair = [0, 12];

const radians = (degrees: number): number => (degrees * Math.PI) / 180;
const round = Math.round;
const point = (x: number, y: number): Point => ({ x, y });
const offset = (from: Point, direction: Point, distance = 1): Point =>
  point(from.x + direction.x * distance, from.y + direction.y * distance);

function bend(
  root: Point,
  tip: Point,
  first: number,
  second: number,
  sign: number,
): Point {
  let dx = tip.x - root.x;
  let dy = tip.y - root.y;
  let distance = Math.hypot(dx, dy);
  const reach = first + second - 0.01;
  if (distance > reach) {
    dx *= reach / distance;
    dy *= reach / distance;
    distance = reach;
  }
  const along =
    (first * first - second * second + distance * distance) / (2 * distance);
  const height = Math.sqrt(Math.max(0, first * first - along * along));
  const ux = dx / distance;
  const uy = dy / distance;
  const one = point(
    root.x + ux * along - uy * height,
    root.y + uy * along + ux * height,
  );
  const other = point(
    root.x + ux * along + uy * height,
    root.y + uy * along - ux * height,
  );
  return (one.x - other.x) * sign >= 0 ? one : other;
}

interface Leg {
  readonly knee: Point;
  readonly ankle: Point;
}

interface Arm {
  readonly elbow: Point;
  readonly hand: Point;
}

interface Skeleton {
  readonly walking: boolean;
  readonly breath: boolean;
  readonly blink: boolean;
  readonly hip: Point;
  readonly spine: Point;
  readonly belly: Point;
  readonly torso: number;
  readonly top: Point;
  readonly shoulder: Point;
  readonly nearLeg: Leg;
  readonly farLeg: Leg;
  readonly nearArm: Arm;
  readonly farArm: Arm;
  readonly headAt: Point;
}

function skeletonOf(
  shape: StageShape,
  traits: CharacterTraits,
  animation: CharacterAnimation,
  frame: number,
  speed: TraitLevel,
): Skeleton {
  const walking = animation === "walk";
  const phase = walking ? (2 * Math.PI * frame) / WALK_FRAMES : 0;
  const breath = !walking && IDLE_BREATH_FRAMES.includes(frame % IDLE_FRAMES);
  const blink = !walking && frame % IDLE_FRAMES === IDLE_BLINK_FRAME;
  const hunched = traits.social === 0;
  const open = traits.social === 2;
  const lean =
    shape.lean +
    (hunched ? shape.hunch : open ? -shape.open : 0) +
    (walking && !shape.quad ? WALK_LEAN[speed] : 0);
  const bob = walking ? round(shape.bob[speed] * Math.abs(Math.sin(phase))) : 0;
  const hip = point(
    shape.hipX,
    ANKLE_ROW - (shape.thigh + shape.shin) + shape.crouch + bob,
  );
  const spine = point(Math.sin(radians(lean)), -Math.cos(radians(lean)));
  const belly = point(Math.cos(radians(lean)), Math.sin(radians(lean)));
  const torso = shape.torso + (breath && !shape.quad ? 1 : 0);
  const top = offset(hip, spine, torso);
  const shoulder = offset(hip, spine, torso - 1.5);

  const leg = (legPhase: number, restX: number): Leg => {
    const ankle = point(
      hip.x + (walking ? shape.step[speed] * Math.sin(legPhase) : restX),
      ANKLE_ROW -
        (walking ? shape.lift[speed] * Math.max(0, Math.cos(legPhase)) : 0),
    );
    return { knee: bend(hip, ankle, shape.thigh, shape.shin, 1), ankle };
  };
  const nearLeg = leg(phase, shape.footNear);
  const farLeg = leg(phase + Math.PI, shape.footFar);

  let nearArm: Arm;
  let farArm: Arm;
  if (shape.quad) {
    const front = (armPhase: number, restX: number): Arm => {
      const hand = point(
        shoulder.x +
          restX +
          (walking ? shape.step[speed] * Math.sin(armPhase) : 0),
        ANKLE_ROW -
          (walking ? shape.lift[speed] * Math.max(0, Math.cos(armPhase)) : 0),
      );
      return { elbow: bend(shoulder, hand, shape.upper, shape.fore, -1), hand };
    };
    nearArm = front(phase + Math.PI, shape.handNear);
    farArm = front(phase, shape.handFar);
  } else {
    const forward = ([angle, flex]: Pair): Arm => {
      const elbow = offset(
        shoulder,
        point(Math.sin(radians(angle)), Math.cos(radians(angle))),
        shape.upper,
      );
      return {
        elbow,
        hand: offset(
          elbow,
          point(
            Math.sin(radians(angle + flex)),
            Math.cos(radians(angle + flex)),
          ),
          shape.fore,
        ),
      };
    };
    const carry = hunched ? 5 : open ? -4 : 0;
    const swing = walking ? shape.swing[speed] * Math.sin(phase) : 0;
    const walkArm = shape.armWalk ?? DEFAULT_ARM_WALK;
    const nearPose: Pair = walking
      ? [walkArm[0] - swing + carry, walkArm[1] + speed * 8]
      : [3 + carry, 9];
    const farPose: Pair =
      walking && shape.farFixed !== true
        ? [walkArm[0] + swing + carry, walkArm[1] + speed * 8]
        : shape.armFar;
    nearArm = forward(nearPose);
    farArm = forward(farPose);
  }

  const headShift = hunched
    ? shape.headHunch
    : open
      ? shape.headOpen
      : ([0, 0] as const);
  const headAt = point(
    round(top.x + shape.headAt[0] + headShift[0]),
    round(top.y + shape.headAt[1] + headShift[1]),
  );
  return {
    walking,
    breath,
    blink,
    hip,
    spine,
    belly,
    torso,
    top,
    shoulder,
    nearLeg,
    farLeg,
    nearArm,
    farArm,
    headAt,
  };
}

interface Materials {
  readonly torso: PixelColor;
  readonly upper: PixelColor;
  readonly fore: PixelColor;
  readonly hand: PixelColor;
  readonly leg: PixelColor;
  readonly foot: PixelColor;
  readonly shoe: boolean;
}

const FAR_LIMB_DARK: PixelColor = "dark";

function farTone(color: PixelColor): PixelColor {
  if (color === "paper") {
    return "tone";
  }
  return color === "tone" ? "shade" : FAR_LIMB_DARK;
}

function materialsOf(shape: StageShape): Materials {
  const fur: PixelColor = shape.fur ?? "tone";
  switch (shape.wear) {
    case "fur":
      return {
        torso: fur,
        upper: fur,
        fore: fur,
        hand: "paper",
        leg: fur,
        foot: "paper",
        shoe: false,
      };
    case "tunic":
      return {
        torso: "shade",
        upper: "paper",
        fore: "paper",
        hand: "paper",
        leg: "paper",
        foot: "paper",
        shoe: false,
      };
    case "shirt":
      return {
        torso: "paper",
        upper: "paper",
        fore: "paper",
        hand: "paper",
        leg: "shade",
        foot: FAR_LIMB_DARK,
        shoe: true,
      };
    case "jumper":
      return {
        torso: "tone",
        upper: "tone",
        fore: "tone",
        hand: "paper",
        leg: "shade",
        foot: FAR_LIMB_DARK,
        shoe: true,
      };
  }
}

const WEIGHT_PROFILES = [
  { base: 5.0, belly: 3.6, back: 4.5 },
  { base: 4.2, belly: 1.5, back: 4.2 },
  { base: 3.5, belly: 0.2, back: 4.0 },
] as const;

const GYM_PROFILES = [
  { at: 0.2, belly: 1.0, chest: -0.8 },
  { at: 0.3, belly: 0, chest: 0.2 },
  { at: 0.4, belly: -0.4, chest: 1.8 },
] as const;

const ARM_WIDTHS = [2, 3, 4] as const;
const FOREARM_WIDTHS = [2, 2, 3] as const;

const bump = (value: number): number => Math.exp(-value * value);

type FrontHit = readonly [number, number, number];

export interface CharacterAnchors {
  readonly head: Point;
  readonly eye: Point;
  readonly hip: Point;
  readonly hand: Point;
}

export interface CharacterDrawing {
  readonly grid: PixelGrid;
  readonly anchors: CharacterAnchors;
}

export function drawCharacter(pose: CharacterPose): CharacterDrawing {
  const { traits } = pose;
  const animation = pose.animation ?? "idle";
  const frame = pose.frame ?? 0;
  const speed = traits.activity;
  const glasses = traits.learning === 1;
  const shape = STAGE_SHAPES[pose.stage];
  const bones = skeletonOf(shape, traits, animation, frame, speed);
  const materials = materialsOf(shape);
  const grid = new PixelGrid(CHARACTER_CELL, CHARACTER_CELL);
  const { hip, spine, belly } = bones;
  const along = (x: number, y: number): number =>
    (x - hip.x) * spine.x + (y - hip.y) * spine.y;
  const front = (x: number, y: number): number =>
    (x - hip.x) * belly.x + (y - hip.y) * belly.y;
  const emptyMask = (): PixelMask =>
    new PixelMask(CHARACTER_CELL, CHARACTER_CELL);
  const limb = (from: Point, to: Point, width: number): PixelMask =>
    emptyMask().limb(from.x, from.y, to.x, to.y, width);

  const paintBand = (
    mask: PixelMask,
    tip: Point,
    root: Point,
    color: PixelColor,
    layer: PixelLayer,
    from: number,
    to: number,
  ): void => {
    const length = Math.hypot(root.x - tip.x, root.y - tip.y) || 1;
    const unit = point((root.x - tip.x) / length, (root.y - tip.y) / length);
    const hits: (readonly [number, number])[] = [];
    mask.each((x, y) => {
      const distance =
        (x - round(tip.x)) * unit.x + (y - round(tip.y)) * unit.y;
      if (distance >= from && distance < to && grid.get(x, y) !== "ink") {
        hits.push([x, y]);
      }
    });
    grid.layer = layer;
    hits.forEach(([x, y]) => {
      grid.set(x, y, color);
    });
  };

  grid.layer = "body";
  if (shape.tail === true) {
    const tail = emptyMask()
      .limb(hip.x - 3, hip.y - 1, hip.x - 6, hip.y - 4, 2)
      .limb(hip.x - 6, hip.y - 4, hip.x - 7, hip.y - 9, 2)
      .limb(hip.x - 7, hip.y - 9, hip.x - 5, hip.y - 12, 2);
    grid.stamp(tail, shape.fur ?? "tone");
  }
  const thighWidth =
    shape.legW + (shape.quad ? 0 : 1) + (traits.weight === 0 ? 1 : 0);
  const drawLeg = (
    leg: Leg,
    fill: PixelColor,
    footFill: PixelColor,
    shift: number,
  ): PixelMask => {
    const root = point(hip.x + shift, hip.y);
    const shinMask = limb(leg.knee, leg.ankle, shape.legW);
    const legMask = limb(root, leg.knee, thighWidth).union(shinMask);
    const ankleX = round(leg.ankle.x);
    const ankleY = round(leg.ankle.y);
    const foot = emptyMask();
    if (materials.shoe) {
      foot.rect(ankleX - 1, ankleY, 5, 2);
    } else {
      foot.rect(ankleX - 1, ankleY + 1, 4, 1);
    }
    grid.stamp(legMask, fill);
    grid.stamp(foot, footFill);
    if (!materials.shoe) {
      grid
        .set(ankleX, ankleY, fill)
        .set(ankleX - 1, ankleY, fill)
        .set(ankleX + 1, ankleY, fill);
    }
    return shinMask;
  };
  drawLeg(
    bones.farLeg,
    farTone(materials.leg),
    materials.shoe ? materials.foot : farTone(materials.foot),
    shape.quad ? 0 : 1,
  );

  grid.layer = "arms";
  const armWidth = ARM_WIDTHS[traits.gym];
  const forearmWidth = FOREARM_WIDTHS[traits.gym];
  const drawArm = (
    arm: Arm,
    upperFill: PixelColor,
    foreFill: PixelColor,
    handFill: PixelColor,
    upperWidth: number,
    lowerWidth: number,
  ): PixelMask => {
    const upper = limb(bones.shoulder, arm.elbow, upperWidth);
    const lower = limb(arm.elbow, arm.hand, lowerWidth);
    grid.stamp(upper, upperFill);
    grid.stamp(lower, foreFill);
    const handX = round(arm.hand.x);
    const handY = round(arm.hand.y);
    const hand = emptyMask().brush(
      handX,
      handY,
      shape.quad ? 3 : lowerWidth === 3 ? 4 : 3,
    );
    if (shape.quad) {
      hand.rect(handX - 1, handY + 1, 4, 1);
    }
    grid.stamp(hand, handFill);
    upper.each((x, y) => {
      if (lower.has(x, y)) {
        grid.set(x, y, foreFill);
      }
    });
    return lower;
  };
  drawArm(
    bones.farArm,
    farTone(materials.upper),
    farTone(materials.fore),
    farTone(materials.hand),
    Math.max(2, armWidth - 1),
    2,
  );

  grid.layer = "body";
  const hand = point(round(bones.farArm.hand.x), round(bones.farArm.hand.y));
  if (shape.key === "stick") {
    grid.stamp(
      emptyMask().limb(hand.x + 1, hand.y - 15, hand.x + 1, ANKLE_ROW + 1, 1),
      "tone",
    );
    grid.stamp(emptyMask().brush(hand.x, hand.y, 3), farTone(materials.hand));
  }
  if (shape.key === "gather" && bones.walking) {
    grid.stamp(emptyMask().brush(hand.x + 1, hand.y + 2, 3), FAR_LIMB_DARK);
    grid.set(hand.x + 1, hand.y + 2, "shade");
  }
  if (shape.key === "tool") {
    const tip = point(hand.x + 3, hand.y - 10);
    grid.stamp(emptyMask().limb(hand.x, hand.y + 2, tip.x, tip.y, 1), "tone");
    grid.stamp(
      emptyMask()
        .rect(tip.x - 1, tip.y - 2, 5, 3)
        .rect(tip.x + 3, tip.y + 1, 1, 1),
      "shade",
    );
    grid.stamp(emptyMask().brush(hand.x, hand.y, 3), farTone(materials.hand));
  }

  grid.layer = "silhouette";
  const torsoLength = bones.torso;
  const weightProfile = WEIGHT_PROFILES[traits.weight];
  const gymProfile = GYM_PROFILES[traits.gym];
  const hunched = traits.social === 0 && !shape.quad;
  const chest =
    gymProfile.chest +
    (traits.social === 2 ? 0.5 : 0) +
    (bones.breath ? 0.6 : 0) -
    (hunched ? 0.6 : 0);
  const frontAt = (v: number): number =>
    weightProfile.base +
    Math.max(0, weightProfile.belly + gymProfile.belly) *
      bump((v - gymProfile.at * torsoLength) / 3.2) +
    chest * bump((v - 0.68 * torsoLength) / 2.6);
  const backAt = (v: number): number =>
    weightProfile.back +
    (hunched ? 1.7 * bump((v - 0.8 * torsoLength) / 2.6) : 0);
  const lowest = shape.wear === "tunic" ? -5.2 : shape.quad ? -3.2 : -2.4;
  const highest = torsoLength + (shape.quad ? 1.5 : 2.5);
  const torso = emptyMask();
  for (let y = 0; y < CHARACTER_CELL; y++) {
    for (let x = 0; x < CHARACTER_CELL; x++) {
      const v = along(x, y);
      const u = front(x, y);
      if (v < lowest || v > highest) {
        continue;
      }
      const edge = Math.min(v - lowest, highest - v);
      const rounding =
        shape.wear === "tunic" && v < 0
          ? 0
          : edge < 1
            ? 1.6
            : edge < 2
              ? 0.6
              : 0;
      if (u >= -(backAt(v) - rounding) && u <= frontAt(v) - rounding) {
        torso.add(x, y);
      }
    }
  }
  grid.stamp(torso, materials.torso);
  if (shape.wear === "tunic") {
    torso.each((x, y) => {
      if (!torso.has(x, y + 1) && x % 2 === 0) {
        grid.set(x, y, "ink");
      }
    });
  }

  grid.layer = "arms";
  const frontRow = (from: number, to: number): FrontHit[] => {
    const hits: FrontHit[] = [];
    torso.each((x, y) => {
      const distance = along(x, y);
      if (distance >= from && distance < to) {
        hits.push([x, y, front(x, y)]);
      }
    });
    return hits.sort((one, other) => other[2] - one[2]);
  };
  const inkSecondAndThird = (hits: readonly FrontHit[]): void => {
    hits.slice(1, 3).forEach(([x, y]) => {
      grid.set(x, y, "ink");
    });
  };
  if (traits.gym === 0) {
    inkSecondAndThird(frontRow(0.8, 1.6));
  }
  if (traits.gym === 2) {
    inkSecondAndThird(frontRow(2.2, 3.0));
    inkSecondAndThird(frontRow(4.4, 5.2));
  }

  grid.layer = "waistBand";
  frontRow(2.8, 4.0).forEach(([x, y]) => {
    grid.set(x, y, "body");
  });

  grid.layer = "body";
  if (shape.key === "bag") {
    const strap = point(round(bones.top.x) + 2, round(bones.top.y) + 2);
    const bag = point(round(hip.x) - 5, round(hip.y) - 3);
    grid.line(strap.x, strap.y, bag.x + 3, bag.y, "ink");
    grid.stamp(emptyMask().rect(bag.x - 1, bag.y, 5, 5), FAR_LIMB_DARK);
    grid.set(bag.x + 1, bag.y + 1, "paper");
  }

  const shin = drawLeg(
    bones.nearLeg,
    materials.leg,
    materials.foot,
    shape.quad ? 0 : -1,
  );
  if (shape.wear === "tunic") {
    torso.each((x, y) => {
      if (along(x, y) < 0.5) {
        grid.set(
          x,
          y,
          !torso.has(x, y + 1) && x % 2 === 0 ? "ink" : materials.torso,
        );
      }
    });
    torso.each((x, y) => {
      if (along(x, y) < 0.5) {
        for (const [stepX, stepY] of [
          [1, 0],
          [-1, 0],
          [0, 1],
        ] as const) {
          if (!torso.has(x + stepX, y + stepY)) {
            grid.set(x + stepX, y + stepY, "ink");
          }
        }
      }
    });
  }
  paintBand(
    shin,
    bones.nearLeg.ankle,
    bones.nearLeg.knee,
    "activity",
    "ankleBand",
    materials.shoe ? 1 : 2,
    materials.shoe ? 2.2 : 3.2,
  );

  grid.layer = "body";
  const head: Head = HEADS[shape.head];
  const headX = bones.headAt.x;
  const headY = bones.headAt.y;
  const before = new PixelGrid(CHARACTER_CELL, CHARACTER_CELL).blit(grid);
  grid.art(
    head.rows,
    { K: "ink", F: shape.fur ?? "tone", W: "paper" },
    headX,
    headY,
  );
  const headCell = (x: number, y: number): boolean => {
    const character = head.rows[y]?.[x];
    return character !== undefined && character !== ".";
  };
  const collar: (readonly [number, number])[] = [];
  for (let y = 0; y < CHARACTER_CELL; y++) {
    for (let x = 0; x < CHARACTER_CELL; x++) {
      if (
        !torso.has(x, y) ||
        grid.get(x, y) === "ink" ||
        before.get(x, y) !== grid.get(x, y)
      ) {
        continue;
      }
      const relativeX = x - headX;
      const relativeY = y - headY;
      const touches = (
        [
          [0, -1],
          [1, 0],
          [-1, 0],
        ] as const
      ).some(([stepX, stepY]) =>
        headCell(relativeX + stepX, relativeY + stepY),
      );
      if (touches && !headCell(relativeX, relativeY)) {
        collar.push([x, y]);
      }
    }
  }

  grid.layer = "eyes";
  const eyeX = headX + head.eye[0];
  const eyeY = headY + head.eye[1] + (traits.social === 0 ? 1 : 0);
  if (bones.blink) {
    grid.set(eyeX, eyeY + 1, "ink").set(eyeX + 1, eyeY + 1, "ink");
  } else if (traits.sleep === 0) {
    grid
      .set(eyeX - 1, eyeY, "ink")
      .set(eyeX, eyeY, "ink")
      .set(eyeX + 1, eyeY, "ink")
      .set(eyeX, eyeY + 1, "ink");
  } else {
    grid.set(eyeX, eyeY, "ink").set(eyeX, eyeY + 1, "ink");
  }
  if (traits.sleep === 1) {
    grid.set(eyeX, eyeY + 2, "sleep").set(eyeX + 1, eyeY + 2, "sleep");
  }
  if (traits.sleep === 0) {
    grid
      .set(eyeX - 1, eyeY + 2, "sleep")
      .set(eyeX, eyeY + 2, "sleep")
      .set(eyeX + 1, eyeY + 2, "sleep");
    if (!glasses) {
      grid.set(eyeX, eyeY + 3, "sleep").set(eyeX + 1, eyeY + 3, "sleep");
    }
  }

  grid.layer = "posture";
  if (head.nostril !== undefined) {
    grid.set(headX + head.nostril[0], headY + head.nostril[1], "ink");
  }
  if (traits.social === 2) {
    grid
      .set(headX + head.mouth[0], headY + head.mouth[1], "ink")
      .set(headX + head.mouth[0] + 1, headY + head.mouth[1], "ink");
  }
  if (traits.social === 0) {
    grid.set(headX + head.mouth[0] + 1, headY + head.mouth[1], "ink");
  }

  grid.layer = "glasses";
  if (glasses) {
    for (let step = -2; step <= 2; step++) {
      grid
        .set(eyeX + step, eyeY - 1, "learning")
        .set(eyeX + step, eyeY + 3, "learning");
    }
    for (let step = -1; step <= 3; step++) {
      grid
        .set(eyeX - 2, eyeY + step, "learning")
        .set(eyeX + 2, eyeY + step, "learning");
    }
    for (let step = 3; step <= 6; step++) {
      grid.set(eyeX - step, eyeY, "learning");
    }
  }

  grid.layer = "arms";
  const forearm = drawArm(
    bones.nearArm,
    materials.upper,
    materials.fore,
    materials.hand,
    armWidth,
    forearmWidth,
  );
  if (traits.gym === 2 && !shape.quad) {
    const upperArm = point(
      bones.nearArm.elbow.x - bones.shoulder.x,
      bones.nearArm.elbow.y - bones.shoulder.y,
    );
    const middle = offset(bones.shoulder, upperArm, 0.55);
    const side = point(-upperArm.y, upperArm.x);
    const length = Math.hypot(side.x, side.y) || 1;
    grid.set(
      round(middle.x - (side.x / length) * 1),
      round(middle.y - (side.y / length) * 1),
      "ink",
    );
  }
  paintBand(
    forearm,
    bones.nearArm.hand,
    bones.nearArm.elbow,
    "gym",
    "wristBand",
    shape.quad ? 2 : 1.5,
    shape.quad ? 3.6 : 3.5,
  );

  grid.layer = "neckBand";
  collar.forEach(([x, y]) => {
    grid.set(x, y, "social");
  });

  grid.layer = "puff";
  const mouthX = headX + (head.rows[0]?.length ?? 0);
  const mouthY = headY + head.mouth[1];
  const puffStep =
    bones.walking && speed === 0
      ? (PUFF_STEPS[frame % WALK_FRAMES] ?? null)
      : null;
  if (puffStep !== null) {
    const puffX = mouthX + 1 + puffStep * 2;
    const puffY = mouthY - puffStep;
    const puff = emptyMask();
    if (puffStep === 0) {
      puff.rect(puffX, puffY, 2, 1);
    }
    if (puffStep === 1) {
      puff.rect(puffX, puffY - 1, 2, 2);
    }
    if (puffStep === 2) {
      puff.rect(puffX, puffY - 1, 3, 2).add(puffX + 1, puffY - 2);
    }
    grid.stamp(puff, "paper", "ink");
  }

  return {
    grid,
    anchors: {
      head: bones.headAt,
      eye: point(eyeX, eyeY),
      hip: point(round(hip.x), round(hip.y)),
      hand,
    },
  };
}

const PROP_LINE: PixelColor = "shade";

export function drawProp(stage: StageNumber): PixelGrid {
  const grid = new PixelGrid(CHARACTER_CELL, CHARACTER_CELL);
  grid.layer = "prop";
  const emptyMask = (): PixelMask =>
    new PixelMask(CHARACTER_CELL, CHARACTER_CELL);
  const { key } = STAGE_SHAPES[stage];
  if (key === "gather") {
    grid
      .rect(41, 14, 2, 30, PROP_LINE)
      .rect(40, 42, 1, 2, PROP_LINE)
      .rect(43, 42, 1, 2, PROP_LINE);
    grid
      .line(41, 22, 36, 17, PROP_LINE)
      .line(36, 17, 32, 17, PROP_LINE)
      .line(43, 20, 45, 16, PROP_LINE);
    const crown = emptyMask()
      .disk(33, 8, 3.6)
      .disk(38, 5, 4.6)
      .disk(43, 6, 4.2)
      .disk(45, 11, 2.4)
      .disk(36, 11, 3.4)
      .disk(41, 11, 3.6);
    grid.stamp(crown, "tone", PROP_LINE);
    grid
      .rect(36, 3, 3, 1, "mist")
      .rect(32, 7, 2, 1, "mist")
      .rect(41, 4, 3, 1, "mist")
      .rect(37, 9, 2, 1, "mist");
    for (const [x, y] of [
      [35, 6],
      [43, 8],
      [39, 11],
      [33, 11],
    ] as const) {
      grid.rect(x, y, 2, 2, FAR_LIMB_DARK);
    }
    grid.stamp(emptyMask().rect(31, 18, 2, 2), FAR_LIMB_DARK, "ink");
  }
  if (key === "desk") {
    grid.stamp(emptyMask().rect(24, 26, 22, 1), "tone", PROP_LINE);
    grid.stamp(emptyMask().rect(27, 28, 1, 15), "tone", PROP_LINE);
    grid.stamp(emptyMask().rect(43, 28, 1, 15), "tone", PROP_LINE);
    grid.stamp(emptyMask().rect(35, 12, 9, 8), "paper", FAR_LIMB_DARK);
    grid
      .rect(37, 14, 5, 1, "tone")
      .rect(37, 16, 3, 1, "tone")
      .rect(37, 18, 4, 1, "tone");
    grid.rect(39, 21, 1, 3, PROP_LINE).rect(37, 24, 5, 1, PROP_LINE);
    grid.stamp(emptyMask().rect(26, 24, 5, 1), "tone", PROP_LINE);
  }
  return grid;
}

export function drawGround(width: number): PixelGrid {
  const grid = new PixelGrid(width, CHARACTER_CELL);
  grid.layer = "scene";
  return grid.rect(0, GROUND_ROW, width, 1, "ground");
}

export interface CharacterCellOptions extends CharacterPose {
  readonly ground?: boolean;
}

export function drawCharacterCell(options: CharacterCellOptions): PixelGrid {
  const grid = new PixelGrid(CHARACTER_CELL, CHARACTER_CELL);
  if (options.ground !== false) {
    grid.blit(drawGround(CHARACTER_CELL));
  }
  if ((options.animation ?? "idle") === "idle") {
    grid.blit(drawProp(options.stage));
  }
  return grid.blit(drawCharacter(options).grid);
}
