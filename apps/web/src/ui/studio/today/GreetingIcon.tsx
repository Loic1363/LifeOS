import type { ReactElement } from "react";
import styles from "./today-parts.module.css";

export type GreetingIconPeriod = "morning" | "afternoon" | "evening" | "night";

const VIEW = 40;
const CENTRE = VIEW / 2;
const DEGREES = Math.PI / 180;

function ray(
  centreY: number,
  angle: number,
  inner: number,
  outer: number,
): string {
  const cos = Math.cos(angle * DEGREES);
  const sin = Math.sin(angle * DEGREES);
  return `M${String(CENTRE + cos * inner)} ${String(centreY + sin * inner)}L${String(CENTRE + cos * outer)} ${String(centreY + sin * outer)}`;
}

const RISING_RAYS = [-150, -120, -90, -60, -30];
const SUN_RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

function RisingSun(): ReactElement {
  return (
    <>
      <path d="M11 26a9 9 0 0 1 18 0" />
      <path d={RISING_RAYS.map((angle) => ray(26, angle, 12, 16)).join("")} />
      <path d="M6 30H34" />
    </>
  );
}

function Sun(): ReactElement {
  return (
    <>
      <circle cx={CENTRE} cy={CENTRE} r={7} />
      <path d={SUN_RAYS.map((angle) => ray(CENTRE, angle, 11, 15)).join("")} />
    </>
  );
}

function SettingSun(): ReactElement {
  return (
    <>
      <path d="M12 27a8 8 0 0 1 16 0" />
      <path d="M6 27H34M11 32H29" />
      <path d="M20 9v4M14 14l2 2M26 14l-2 2" />
    </>
  );
}

function Moon(): ReactElement {
  return (
    <>
      <path d="M26 25.5A10 10 0 0 1 17.5 11a10 10 0 1 0 11.6 13.4 10 10 0 0 1-3.1 1.1z" />
      <circle className={styles["star"]} cx={28} cy={10} r={1.2} />
      <circle className={styles["star"]} cx={33} cy={17} r={1} />
      <circle className={styles["star"]} cx={24} cy={5} r={0.9} />
    </>
  );
}

const DRAWINGS: Readonly<Record<GreetingIconPeriod, () => ReactElement>> = {
  morning: RisingSun,
  afternoon: Sun,
  evening: SettingSun,
  night: Moon,
};

export function GreetingIcon({
  period,
}: {
  readonly period: GreetingIconPeriod;
}): ReactElement {
  const Drawing = DRAWINGS[period];
  return (
    <svg
      className={styles["greetingIcon"]}
      viewBox={`0 0 ${String(VIEW)} ${String(VIEW)}`}
      data-period={period}
      aria-hidden="true"
    >
      <Drawing />
    </svg>
  );
}
