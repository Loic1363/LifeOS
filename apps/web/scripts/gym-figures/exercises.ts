import {
  type Point,
  degrees,
  distance,
  dot,
  between,
  easeInOut,
  mix,
  mixPoints,
  moved,
  radians,
  rotationOfDownward,
  rotationOfUpward,
  solveTwoBones,
} from "./geometry.ts";
import {
  ANKLE_HEIGHT,
  ARM_REACH,
  BODY_LENGTH,
  EFFORT_FROWN,
  HAND_RADIUS,
  LEG_LENGTH,
  SEGMENT,
  type Pose,
  ankleHeightAt,
  shoulderAbove,
} from "./rig.ts";

export const FIGURE_NAMES = [
  "push-up",
  "elevated-push-up",
  "squat",
  "curl",
  "plank",
  "crunch",
  "neutral",
] as const;

export type FigureName = (typeof FIGURE_NAMES)[number];

export interface Support {
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

export interface Loop {
  readonly seconds: number;
  readonly effortAt: (loopShare: number) => number;
}

export interface FrameBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Figure {
  readonly name: FigureName;
  readonly title: string;
  readonly loop: Loop | null;
  readonly restingEffort: number;
  readonly groundY: number;
  readonly groundSpan: readonly [number, number];
  readonly frame: FrameBox;
  readonly support?: Support;
  readonly dumbbell: boolean;
  readonly poseAt: (effort: number) => Pose;
}

const STRAIGHT_ARM_SLACK = 0.9;
const LEAN_SEARCH_FROM = 60;
const LEAN_SEARCH_STEP = 0.02;

function repetition(
  reachedAt: number,
  heldUntil: number,
  backAt: number,
): (loopShare: number) => number {
  return (loopShare) => {
    if (loopShare < reachedAt) {
      return easeInOut(loopShare / reachedAt);
    }
    if (loopShare < heldUntil) {
      return 1;
    }
    return loopShare < backAt
      ? 1 - easeInOut((loopShare - heldUntil) / (backAt - heldUntil))
      : 0;
  };
}

function breathing(loopShare: number): number {
  return (1 - Math.cos(2 * Math.PI * loopShare)) / 2;
}

export interface PlankLine {
  readonly ankle: Point;
  readonly along: Point;
  readonly belly: Point;
}

export function plankLine(ankle: Point, lean: number): PlankLine {
  const angle = radians(lean);
  return {
    ankle,
    along: [Math.cos(angle), -Math.sin(angle)],
    belly: [Math.sin(angle), Math.cos(angle)],
  };
}

interface PushUpSetup {
  readonly groundY: number;
  readonly ankleX: number;
  readonly footRotation: number;
  readonly handSurfaceY: number;
  readonly lowestShoulderY: number;
  readonly handLead: number;
}

export interface PushUpGeometry {
  readonly hand: Point;
  readonly topLean: number;
  readonly bottomLean: number;
  readonly lineAt: (effort: number) => PlankLine;
  readonly poseAt: (effort: number) => Pose;
}

export function pushUpGeometry(setup: PushUpSetup): PushUpGeometry {
  const ankle: Point = [
    setup.ankleX,
    setup.groundY - ankleHeightAt(setup.footRotation),
  ];
  const shoulderAt = (lean: number): Point =>
    moved(ankle, plankLine(ankle, lean).along, BODY_LENGTH);
  const bottomLean = degrees(
    Math.asin((ankle[1] - setup.lowestShoulderY) / BODY_LENGTH),
  );
  const bottom = plankLine(ankle, bottomLean);
  const lowestShoulder = shoulderAt(bottomLean);
  const handY = setup.handSurfaceY - HAND_RADIUS;
  const drop = (handY - lowestShoulder[1]) / bottom.belly[1];
  const hand = moved(
    moved(lowestShoulder, bottom.belly, drop),
    [1, 0],
    setup.handLead,
  );
  let topLean = bottomLean;
  for (
    let lean = LEAN_SEARCH_FROM;
    lean > bottomLean;
    lean -= LEAN_SEARCH_STEP
  ) {
    if (distance(shoulderAt(lean), hand) <= ARM_REACH - STRAIGHT_ARM_SLACK) {
      topLean = lean;
      break;
    }
  }
  const lineAt = (effort: number): PlankLine =>
    plankLine(ankle, mix(topLean, bottomLean, effort));
  return {
    hand,
    topLean,
    bottomLean,
    lineAt,
    poseAt: (effort) => {
      const lean = mix(topLean, bottomLean, effort);
      const line = plankLine(ankle, lean);
      const shoulder = moved(ankle, line.along, BODY_LENGTH);
      const tilt = 90 - lean;
      const arm = solveTwoBones(
        shoulder,
        hand,
        SEGMENT.upperArm,
        SEGMENT.hand,
        (candidate, other) =>
          dot(between(shoulder, candidate), line.along) <
          dot(between(shoulder, other), line.along),
      );
      return {
        hip: moved(ankle, line.along, LEG_LENGTH),
        pelvis: tilt,
        chest: tilt,
        head: tilt - 26 - 12 * effort,
        thigh: tilt,
        shin: tilt,
        foot: setup.footRotation,
        shoulder,
        upperArm: arm.first,
        forearm: arm.second,
        eye: EFFORT_FROWN * effort,
      };
    },
  };
}

const PUSH_UP_GROUND = 184;
const PUSH_UP_ANKLE_X = 24;

export const PUSH_UP_GEOMETRY = pushUpGeometry({
  groundY: PUSH_UP_GROUND,
  ankleX: PUSH_UP_ANKLE_X,
  footRotation: 78,
  handSurfaceY: PUSH_UP_GROUND,
  lowestShoulderY: PUSH_UP_GROUND - 31,
  handLead: 4,
});

const ELEVATED_GROUND = 202;
const ELEVATED_ANKLE_X = 26;
const STOOL_HEIGHT = 40;
const STOOL_TOP = ELEVATED_GROUND - STOOL_HEIGHT;
const STOOL_BEHIND_HAND = 17;
const STOOL_BEYOND_HAND = 27;

export const ELEVATED_PUSH_UP_GEOMETRY = pushUpGeometry({
  groundY: ELEVATED_GROUND,
  ankleX: ELEVATED_ANKLE_X,
  footRotation: 68,
  handSurfaceY: STOOL_TOP,
  lowestShoulderY: STOOL_TOP - 31,
  handLead: 4,
});

const pushUp: Figure = {
  name: "push-up",
  title: "Push-up",
  loop: { seconds: 2, effortAt: repetition(0.46, 0.52, 0.92) },
  restingEffort: 1,
  groundY: PUSH_UP_GROUND,
  groundSpan: [10, 230],
  frame: { x: 6, y: PUSH_UP_GROUND - 134, width: 228, height: 144 },
  dumbbell: false,
  poseAt: PUSH_UP_GEOMETRY.poseAt,
};

const elevatedPushUp: Figure = {
  name: "elevated-push-up",
  title: "Elevated push-up",
  loop: { seconds: 2, effortAt: repetition(0.46, 0.52, 0.92) },
  restingEffort: 1,
  groundY: ELEVATED_GROUND,
  groundSpan: [10, 230],
  frame: { x: 6, y: ELEVATED_GROUND - 172, width: 228, height: 182 },
  support: {
    left: ELEVATED_PUSH_UP_GEOMETRY.hand[0] - STOOL_BEHIND_HAND,
    right: ELEVATED_PUSH_UP_GEOMETRY.hand[0] + STOOL_BEYOND_HAND,
    top: STOOL_TOP,
  },
  dumbbell: false,
  poseAt: ELEVATED_PUSH_UP_GEOMETRY.poseAt,
};

const STANDING_GROUND = 226;

const kneeForward = (candidate: Point, other: Point): boolean =>
  candidate[0] > other[0];

const squat: Figure = (() => {
  const ankle: Point = [100, STANDING_GROUND - ANKLE_HEIGHT];
  const standingHip = moved(ankle, [-1, -91.5]);
  const lowestHip = moved(ankle, [-30, -47]);
  return {
    name: "squat",
    title: "Bodyweight squat",
    loop: { seconds: 2.2, effortAt: repetition(0.46, 0.52, 0.93) },
    restingEffort: 1,
    groundY: STANDING_GROUND,
    groundSpan: [52, 196],
    frame: { x: 48, y: 4, width: 152, height: 232 },
    dumbbell: false,
    poseAt: (effort) => {
      const hip = mixPoints(standingHip, lowestHip, effort);
      const leg = solveTwoBones(
        hip,
        ankle,
        SEGMENT.thigh,
        SEGMENT.shin,
        kneeForward,
      );
      const pelvis = mix(2, 28, effort);
      const chest = mix(4, 40, effort);
      return {
        hip,
        pelvis,
        chest,
        head: mix(0, 9, effort),
        thigh: leg.first,
        shin: leg.second,
        foot: 0,
        shoulder: shoulderAbove(hip, pelvis, chest),
        upperArm: mix(-4, -84, effort),
        forearm: mix(-10, -93, effort),
        eye: EFFORT_FROWN * effort,
      };
    },
  };
})();

interface Stance {
  readonly hip: Point;
  readonly thigh: number;
  readonly shin: number;
}

function standingStance(ankleX: number): Stance {
  const ankle: Point = [ankleX, STANDING_GROUND - ANKLE_HEIGHT];
  const hip = moved(ankle, [-1.5, -91.5]);
  const leg = solveTwoBones(
    hip,
    ankle,
    SEGMENT.thigh,
    SEGMENT.shin,
    kneeForward,
  );
  return { hip, thigh: leg.first, shin: leg.second };
}

const curl: Figure = (() => {
  const stance = standingStance(112);
  return {
    name: "curl",
    title: "Dumbbell biceps curl",
    loop: { seconds: 2, effortAt: repetition(0.4, 0.48, 0.92) },
    restingEffort: 1,
    groundY: STANDING_GROUND,
    groundSpan: [48, 192],
    frame: { x: 44, y: 4, width: 152, height: 232 },
    dumbbell: true,
    poseAt: (effort) => {
      const pelvis = mix(0, -1, effort);
      const chest = mix(2, -2.5, effort);
      return {
        ...stance,
        pelvis,
        chest,
        head: mix(1, -1, effort),
        foot: 0,
        shoulder: shoulderAbove(stance.hip, pelvis, chest),
        upperArm: mix(5, -7, effort),
        forearm: mix(-7, -146, effort),
        farArm: { upperArm: 6, forearm: 0 },
        eye: EFFORT_FROWN * effort,
      };
    },
  };
})();

const plank: Figure = (() => {
  const groundY = 160;
  const footRotation = 78;
  const ankle: Point = [24, groundY - ankleHeightAt(footRotation)];
  const lean = degrees(
    Math.asin(
      (6.8 + SEGMENT.upperArm - ankleHeightAt(footRotation)) / BODY_LENGTH,
    ),
  );
  const line = plankLine(ankle, lean);
  const shoulder = moved(ankle, line.along, BODY_LENGTH);
  const restingHip = moved(ankle, line.along, LEG_LENGTH);
  const hipRise = 1.8;
  return {
    name: "plank",
    title: "Plank",
    loop: { seconds: 2.4, effortAt: breathing },
    restingEffort: 0,
    groundY,
    groundSpan: [10, 230],
    frame: { x: 6, y: groundY - 90, width: 228, height: 100 },
    dumbbell: false,
    poseAt: (effort) => {
      const hip = moved(restingHip, line.belly, -hipRise * effort);
      const legs = rotationOfDownward(ankle[0] - hip[0], ankle[1] - hip[1]);
      const torso = rotationOfUpward(
        shoulder[0] - hip[0],
        shoulder[1] - hip[1],
      );
      return {
        hip,
        pelvis: torso,
        chest: torso,
        head: torso - 16 + 2 * effort,
        thigh: legs,
        shin: legs,
        foot: footRotation,
        shoulder,
        upperArm: 0,
        forearm: -90,
        breath: 1 + 0.045 * effort,
        eye: 10,
      };
    },
  };
})();

const crunch: Figure = (() => {
  const groundY = 166;
  const hip: Point = [136, groundY - 15];
  const ankle: Point = [hip[0] + 58, groundY - ANKLE_HEIGHT];
  const leg = solveTwoBones(
    hip,
    ankle,
    SEGMENT.thigh,
    SEGMENT.shin,
    (candidate, other) => candidate[1] < other[1],
  );
  return {
    name: "crunch",
    title: "Crunch",
    loop: { seconds: 1.8, effortAt: repetition(0.42, 0.5, 0.92) },
    restingEffort: 1,
    groundY,
    groundSpan: [10, 230],
    frame: { x: 6, y: groundY - 98, width: 228, height: 108 },
    dumbbell: false,
    poseAt: (effort) => {
      const pelvis = mix(-90, -86, effort);
      const chest = mix(-88, -52, effort);
      return {
        hip,
        pelvis,
        chest,
        head: chest + mix(2, 15, effort),
        thigh: leg.first,
        shin: leg.second,
        foot: 0,
        shoulder: shoulderAbove(hip, pelvis, chest),
        upperArm: chest - 20,
        forearm: chest - 166,
        eye: EFFORT_FROWN * effort,
      };
    },
  };
})();

const neutral: Figure = (() => {
  const stance = standingStance(120);
  const pose: Pose = {
    ...stance,
    pelvis: 0,
    chest: 2,
    head: 1,
    foot: 0,
    shoulder: shoulderAbove(stance.hip, 0, 2),
    upperArm: 4,
    forearm: -6,
    farArm: { upperArm: 6, forearm: 0 },
    eye: 0,
  };
  return {
    name: "neutral",
    title: "Exercise",
    loop: null,
    restingEffort: 0,
    groundY: STANDING_GROUND,
    groundSpan: [56, 184],
    frame: { x: 44, y: 4, width: 152, height: 232 },
    dumbbell: false,
    poseAt: () => pose,
  };
})();

export const FIGURES: readonly Figure[] = [
  pushUp,
  elevatedPushUp,
  squat,
  curl,
  plank,
  crunch,
  neutral,
];

export function figureNamed(name: FigureName): Figure {
  const figure = FIGURES.find((candidate) => candidate.name === name);
  if (figure === undefined) {
    throw new Error(`No figure is named "${name}"`);
  }
  return figure;
}
