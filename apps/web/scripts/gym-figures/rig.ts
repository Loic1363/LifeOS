import { type Point, downward, moved, radians, upward } from "./geometry.ts";

export const FIGURE_BOX = 240;

export const SEGMENT = {
  pelvis: 20,
  chest: 44,
  upperArm: 37,
  forearm: 34,
  hand: 38,
  thigh: 46,
  shin: 46,
} as const;

export const LEG_LENGTH = SEGMENT.thigh + SEGMENT.shin;
export const BODY_LENGTH = LEG_LENGTH + SEGMENT.pelvis + SEGMENT.chest;
export const ARM_REACH = SEGMENT.upperArm + SEGMENT.hand;
export const FAR_SIDE_OFFSET = 8;
export const ANKLE_HEIGHT = 9;
export const HAND_RADIUS = 6.6;
export const EFFORT_FROWN = 14;
export const NECK_PIVOT: Point = [1.5, -54];
export const EYE_PIVOT: Point = [17.5, -16];
export const BREATH_ORIGIN_X = -16;

const SOLE_POINTS: readonly Point[] = [
  [21.7, 8],
  [21.5, 5.5],
  [18.5, 9],
  [-6, 9],
  [-9, 5.5],
];

export function ankleHeightAt(footRotation: number): number {
  const angle = radians(footRotation);
  return Math.max(
    ...SOLE_POINTS.map(([x, y]) => x * Math.sin(angle) + y * Math.cos(angle)),
  );
}

function capsule(
  startRadius: number,
  endRadius: number,
  length: number,
): string {
  return `M${String(-startRadius)},0A${String(startRadius)},${String(startRadius)} 0 0 1 ${String(startRadius)},0L${String(endRadius)},${String(length)}A${String(endRadius)},${String(endRadius)} 0 0 1 ${String(-endRadius)},${String(length)}Z`;
}

export const SHAPE = {
  upperArm: capsule(8, 6.8, SEGMENT.upperArm),
  forearm: capsule(6.8, 5.6, SEGMENT.forearm),
  thigh: capsule(12.5, 9.5, SEGMENT.thigh),
  thighShorts: "M-12.5,0A12.5,12.5 0 0 1 12.5,0L11.26,19L-11.26,19Z",
  shin: capsule(9, 6.6, SEGMENT.shin),
  foot: "M-8,-3L6,-3.5C11.5,-1 19,1 21.5,5.5C22.5,9 20.5,9 18.5,9L-6,9Q-9,9 -9,5.5Z",
  pelvis:
    "M15,0A15,15 0 0 1 -15,0L-14.5,-19Q-14.5,-24.5 0,-24.5Q14.5,-24.5 14.5,-19Z",
  chest:
    "M-14.5,4C-15,-13 -17.5,-27 -16.5,-40C-16,-51 -8.5,-56 1,-56C10.5,-56 18,-51 18.5,-40C19,-29 16.5,-19 17,-8C17.2,-2 15.5,4 14.5,4Q0,9 -14.5,4Z",
  head: "M-5,-39L13,-39A12,12 0 0 1 25,-27L25,-13A12,12 0 0 1 13,-1L-5,-1A12,12 0 0 1 -17,-13L-17,-27A12,12 0 0 1 -5,-39Z",
  band: "M-16.12,-31.5L24.12,-31.5A12,12 0 0 1 25,-27L25,-24.5L-17,-24.5L-17,-27A12,12 0 0 1 -16.12,-31.5Z",
  eye: "M-2.8,0L2.8,0",
} as const;

export interface ArmPose {
  readonly upperArm: number;
  readonly forearm: number;
}

export interface Pose extends ArmPose {
  readonly hip: Point;
  readonly pelvis: number;
  readonly chest: number;
  readonly head: number;
  readonly thigh: number;
  readonly shin: number;
  readonly foot: number;
  readonly shoulder: Point;
  readonly eye: number;
  readonly farArm?: ArmPose;
  readonly breath?: number;
}

export function shoulderAbove(
  hip: Point,
  pelvis: number,
  chest: number,
): Point {
  return moved(
    moved(hip, upward(pelvis), SEGMENT.pelvis),
    upward(chest),
    SEGMENT.chest,
  );
}

export function elbowOf(pose: Pose): Point {
  return moved(pose.shoulder, downward(pose.upperArm), SEGMENT.upperArm);
}

export function handOf(pose: Pose): Point {
  return moved(elbowOf(pose), downward(pose.forearm), SEGMENT.hand);
}

export function kneeOf(pose: Pose): Point {
  return moved(pose.hip, downward(pose.thigh), SEGMENT.thigh);
}

export function ankleOf(pose: Pose): Point {
  return moved(kneeOf(pose), downward(pose.shin), SEGMENT.shin);
}
