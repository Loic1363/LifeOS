import type { ReactElement } from "react";
import "../../style/figures/gym-figures.css";
import crunch from "./figures/crunch.svg?raw";
import curl from "./figures/curl.svg?raw";
import elevatedPushUp from "./figures/elevated-push-up.svg?raw";
import neutral from "./figures/neutral.svg?raw";
import plank from "./figures/plank.svg?raw";
import pushUp from "./figures/push-up.svg?raw";
import squat from "./figures/squat.svg?raw";
import { useTheme } from "../theme/ThemeProvider";
import styles from "./GymFigure.module.css";

export const GYM_FIGURE_NAMES = [
  "pushUp",
  "elevatedPushUp",
  "squat",
  "curl",
  "plank",
  "crunch",
] as const;

export type GymFigureName = (typeof GYM_FIGURE_NAMES)[number];

export type GymFigureSize = "sm" | "lg";

export type GymFigureMotion = "always" | "hover" | "never";

export const SIMPLIFIED_BELOW_PX = 100;

export const figureHost = { "data-figure-host": "" } as const;

export interface GymFigureProps {
  figure: GymFigureName | null;
  label: string;
  size?: GymFigureSize;
  motion?: GymFigureMotion;
}

interface Drawing {
  readonly className: string;
  readonly markup: string;
}

const NEUTRAL_DRAWING: Drawing = { className: "gf-neutral", markup: neutral };

const DRAWINGS: Readonly<Record<GymFigureName, Drawing>> = {
  pushUp: { className: "gf-push-up", markup: pushUp },
  elevatedPushUp: { className: "gf-elevated-push-up", markup: elevatedPushUp },
  squat: { className: "gf-squat", markup: squat },
  curl: { className: "gf-curl", markup: curl },
  plank: { className: "gf-plank", markup: plank },
  crunch: { className: "gf-crunch", markup: crunch },
};

const MOTION_CLASS: Readonly<Record<GymFigureMotion, string | null>> = {
  always: "gf-always",
  hover: "gf-on-hover",
  never: null,
};

export function isGymFigureName(name: string): name is GymFigureName {
  return GYM_FIGURE_NAMES.some((candidate) => candidate === name);
}

export function GymFigure({
  figure,
  label,
  size = "sm",
  motion = "hover",
}: GymFigureProps): ReactElement {
  const { sizesPx } = useTheme().scale;
  const sizePx = size === "sm" ? sizesPx.figureSm : sizesPx.figureLg;
  const drawing = figure === null ? NEUTRAL_DRAWING : DRAWINGS[figure];
  const classNames = [
    styles["figure"],
    "gf",
    drawing.className,
    sizePx < SIMPLIFIED_BELOW_PX ? "gf-simplified" : null,
    figure === null ? null : MOTION_CLASS[motion],
  ].filter((name) => name !== null && name !== undefined);
  return (
    <span
      className={classNames.join(" ")}
      role="img"
      aria-label={label}
      data-size={size}
      data-figure={figure ?? "neutral"}
      dangerouslySetInnerHTML={{ __html: drawing.markup }}
    />
  );
}
