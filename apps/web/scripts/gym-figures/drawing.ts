import type { Figure, FrameBox } from "./exercises.ts";
import { type Point, formatNumber } from "./geometry.ts";
import {
  EYE_PIVOT,
  FAR_SIDE_OFFSET,
  FIGURE_BOX,
  HAND_RADIUS,
  NECK_PIVOT,
  SEGMENT,
  SHAPE,
  type ArmPose,
  type Pose,
} from "./rig.ts";

export const JOINT = {
  hip: "gfj-hip",
  pelvis: "gfj-pelvis",
  chest: "gfj-chest",
  breath: "gfj-breath",
  head: "gfj-head",
  eye: "gfj-eye",
  thigh: "gfj-thigh",
  knee: "gfj-knee",
  foot: "gfj-foot",
  shoulder: "gfj-shoulder",
  upperArm: "gfj-upper-arm",
  forearm: "gfj-forearm",
  farUpperArm: "gfj-far-upper-arm",
  farForearm: "gfj-far-forearm",
} as const;

export type JointName = keyof typeof JOINT;

export const DUMBBELL_CLASS = "gf-dumbbell";
export const NEAR_LEG_CLASS = "gf-near-leg";

const WHOLE_BOX: FrameBox = {
  x: 0,
  y: 0,
  width: FIGURE_BOX,
  height: FIGURE_BOX,
};
const STOOL_SEAT = 7;
const STOOL_LEG = 6;
const STOOL_RAIL = 4;
const HATCH_PITCH = 4;

type Tone = "skin" | "shirt" | "shade" | "dark" | "tone";

const translate = (point: Point): string =>
  `translate(${formatNumber(point[0])} ${formatNumber(point[1])})`;

const rotate = (angle: number): string => `rotate(${formatNumber(angle)})`;

const outlined = (tone: Tone, path: string): string =>
  `<path class="gf-o gf-${tone}" d="${path}"/>`;

export function hatchIdOf(figure: Figure): string {
  return `gf-hatch-${figure.name}`;
}

function hatched(figure: Figure, path: string): string {
  return `<path class="gf-o gf-hatched" fill="url(#${hatchIdOf(figure)})" d="${path}"/>`;
}

function dumbbell(): string {
  const grip = SEGMENT.hand;
  return (
    `<g class="${DUMBBELL_CLASS}">` +
    `<rect class="gf-prop" x="-14" y="${formatNumber(grip - 1.7)}" width="28" height="3.4"/>` +
    `<rect class="gf-prop" x="-18.5" y="${String(grip - 9)}" width="9" height="18" rx="2.4"/>` +
    `<rect class="gf-prop" x="9.5" y="${String(grip - 9)}" width="9" height="18" rx="2.4"/>` +
    `</g>`
  );
}

function arm(figure: Figure, pose: Pose, far: boolean): string {
  const own: ArmPose = far && pose.farArm !== undefined ? pose.farArm : pose;
  const independent = far && pose.farArm !== undefined;
  const tone: Tone = far ? "shade" : "skin";
  return (
    `<g class="${JOINT.shoulder}" transform="${translate(pose.shoulder)}">` +
    `<g class="${independent ? JOINT.farUpperArm : JOINT.upperArm}" transform="${rotate(own.upperArm)}">` +
    outlined(tone, SHAPE.upperArm) +
    `<g transform="translate(0 ${String(SEGMENT.upperArm)})">` +
    `<g class="${independent ? JOINT.farForearm : JOINT.forearm}" transform="${rotate(own.forearm - own.upperArm)}">` +
    (figure.dumbbell && !far ? dumbbell() : "") +
    outlined(tone, SHAPE.forearm) +
    `<circle class="gf-o gf-${tone}" cy="${String(SEGMENT.hand)}" r="${String(HAND_RADIUS)}"/>` +
    `</g></g></g></g>`
  );
}

function leg(figure: Figure, pose: Pose, far: boolean): string {
  return (
    `<g class="${JOINT.hip}${far ? "" : ` ${NEAR_LEG_CLASS}`}" transform="${translate(pose.hip)}">` +
    `<g class="${JOINT.thigh}" transform="${rotate(pose.thigh)}">` +
    `<g transform="translate(0 ${String(SEGMENT.thigh)})">` +
    `<g class="${JOINT.knee}" transform="${rotate(pose.shin - pose.thigh)}">` +
    outlined(far ? "shade" : "skin", SHAPE.shin) +
    `<g transform="translate(0 ${String(SEGMENT.shin)})">` +
    `<g class="${JOINT.foot}" transform="${rotate(pose.foot - pose.shin)}">` +
    outlined("dark", SHAPE.foot) +
    `</g></g></g></g>` +
    outlined(far ? "shade" : "skin", SHAPE.thigh) +
    (far ? "" : hatched(figure, SHAPE.thighShorts)) +
    `</g></g>`
  );
}

function torso(figure: Figure, pose: Pose): string {
  const breath =
    pose.breath === undefined
      ? ""
      : ` transform="scale(${formatNumber(pose.breath)} 1)"`;
  return (
    `<g class="${JOINT.hip}" transform="${translate(pose.hip)}">` +
    `<g class="${JOINT.pelvis}" transform="${rotate(pose.pelvis)}">` +
    `<g transform="translate(0 ${String(-SEGMENT.pelvis)})">` +
    `<g class="${JOINT.chest}" transform="${rotate(pose.chest - pose.pelvis)}">` +
    `<g class="${JOINT.breath}"${breath}>${outlined("shirt", SHAPE.chest)}</g>` +
    `<g transform="${translate(NECK_PIVOT)}">` +
    `<g class="${JOINT.head}" transform="${rotate(pose.head - pose.chest)}">` +
    outlined("skin", SHAPE.head) +
    `<path class="gf-band" d="${SHAPE.band}"/>` +
    `<g transform="${translate(EYE_PIVOT)}">` +
    `<path class="gf-eye ${JOINT.eye}" d="${SHAPE.eye}" transform="${rotate(pose.eye)}"/>` +
    `</g></g></g></g></g>` +
    hatched(figure, SHAPE.pelvis) +
    `</g></g>`
  );
}

function ground(figure: Figure): string {
  const [from, to] = figure.groundSpan;
  return `<path class="gf-ground" d="M${String(from)},${String(figure.groundY)}L${String(to)},${String(figure.groundY)}"/>`;
}

function stool(figure: Figure): string {
  const { support } = figure;
  if (support === undefined) {
    return "";
  }
  const { left, right, top } = support;
  const legHeight = figure.groundY - top - STOOL_SEAT;
  const rect = (
    tone: Tone,
    x: number,
    y: number,
    width: number,
    height: number,
    radius = 0,
  ): string =>
    `<rect class="gf-o gf-${tone}" x="${formatNumber(x)}" y="${formatNumber(y)}" width="${formatNumber(width)}" height="${formatNumber(height)}"${radius === 0 ? "" : ` rx="${String(radius)}"`}/>`;
  return (
    rect("shade", left + STOOL_LEG, top + STOOL_SEAT, STOOL_LEG, legHeight) +
    rect(
      "shade",
      right - 2 * STOOL_LEG,
      top + STOOL_SEAT,
      STOOL_LEG,
      legHeight,
    ) +
    rect(
      "shade",
      left + 2 * STOOL_LEG,
      top + STOOL_SEAT + legHeight / 2,
      right - left - 4 * STOOL_LEG,
      STOOL_RAIL,
    ) +
    rect("tone", left, top, right - left, STOOL_SEAT, 1.5)
  );
}

function hatchPattern(figure: Figure): string {
  const pitch = String(HATCH_PITCH);
  return (
    `<defs><pattern id="${hatchIdOf(figure)}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
    `<rect class="gf-hatch-ground" width="${pitch}" height="${pitch}"/>` +
    `<path class="gf-hatch-line" d="M${String(HATCH_PITCH / 2)},0L${String(HATCH_PITCH / 2)},${pitch}"/>` +
    `</pattern></defs>`
  );
}

function farSide(content: string): string {
  return `<g class="gf-far" transform="translate(${String(FAR_SIDE_OFFSET)} 0)">${content}</g>`;
}

export function drawFigure(
  figure: Figure,
  effort: number = figure.restingEffort,
  box: FrameBox = WHOLE_BOX,
): string {
  const pose = figure.poseAt(effort);
  const viewBox = [box.x, box.y, box.width, box.height]
    .map(formatNumber)
    .join(" ");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true" focusable="false">` +
    hatchPattern(figure) +
    ground(figure) +
    stool(figure) +
    farSide(arm(figure, pose, true)) +
    farSide(leg(figure, pose, true)) +
    torso(figure, pose) +
    leg(figure, pose, false) +
    arm(figure, pose, false) +
    `</svg>\n`
  );
}
