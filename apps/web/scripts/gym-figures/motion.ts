import { JOINT, type JointName } from "./drawing.ts";
import type { Figure } from "./exercises.ts";
import { type Point, formatNumber } from "./geometry.ts";
import type { Pose } from "./rig.ts";

export const KEYFRAME_STEPS = 20;

export const MOVING_FIGURE =
  ":is(.gf-always, .gf-on-hover:hover, [data-figure-host]:is(:hover, :focus-visible, :has(:focus-visible)) .gf-on-hover)";

const translation = (point: Point): string =>
  `translate(${formatNumber(point[0])}px, ${formatNumber(point[1])}px)`;

const rotation = (angle: number): string => `rotate(${formatNumber(angle)}deg)`;

const NO_TRANSFORM = "";

const TRACKS: Readonly<Record<JointName, (pose: Pose) => string>> = {
  hip: (pose) => translation(pose.hip),
  pelvis: (pose) => rotation(pose.pelvis),
  chest: (pose) => rotation(pose.chest - pose.pelvis),
  breath: (pose) =>
    pose.breath === undefined
      ? NO_TRANSFORM
      : `scale(${formatNumber(pose.breath)}, 1)`,
  head: (pose) => rotation(pose.head - pose.chest),
  eye: (pose) => rotation(pose.eye),
  thigh: (pose) => rotation(pose.thigh),
  knee: (pose) => rotation(pose.shin - pose.thigh),
  foot: (pose) => rotation(pose.foot - pose.shin),
  shoulder: (pose) => translation(pose.shoulder),
  upperArm: (pose) => rotation(pose.upperArm),
  forearm: (pose) => rotation(pose.forearm - pose.upperArm),
  farUpperArm: (pose) =>
    pose.farArm === undefined ? NO_TRANSFORM : rotation(pose.farArm.upperArm),
  farForearm: (pose) =>
    pose.farArm === undefined
      ? NO_TRANSFORM
      : rotation(pose.farArm.forearm - pose.farArm.upperArm),
};

export interface JointAnimation {
  readonly joint: JointName;
  readonly name: string;
  readonly rule: string;
  readonly keyframes: string;
}

export function keyframePosesOf(figure: Figure): readonly Pose[] {
  const { loop } = figure;
  if (loop === null) {
    return [];
  }
  return Array.from({ length: KEYFRAME_STEPS + 1 }, (_, step) =>
    figure.poseAt(loop.effortAt(step / KEYFRAME_STEPS)),
  );
}

function keyframeLines(values: readonly string[]): readonly string[] {
  return values.flatMap((value, step) => {
    const held =
      step > 0 &&
      step < KEYFRAME_STEPS &&
      value === values[step - 1] &&
      value === values[step + 1];
    return held
      ? []
      : [
          `  ${formatNumber((step / KEYFRAME_STEPS) * 100)}% { transform: ${value}; }`,
        ];
  });
}

export function jointAnimationsOf(figure: Figure): readonly JointAnimation[] {
  const { loop } = figure;
  if (loop === null) {
    return [];
  }
  const poses = keyframePosesOf(figure);
  return (Object.keys(TRACKS) as JointName[]).flatMap((joint) => {
    const values = poses.map(TRACKS[joint]);
    if (values.every((value) => value === values[0])) {
      return [];
    }
    const name = `gf-${figure.name}-${joint.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
    return [
      {
        joint,
        name,
        rule: `  ${MOVING_FIGURE}.gf-${figure.name} .${JOINT[joint]} { animation: ${name} ${String(loop.seconds)}s linear infinite; }`,
        keyframes: `@keyframes ${name} {\n${keyframeLines(values).join("\n")}\n}`,
      },
    ];
  });
}
