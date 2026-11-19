import { type ReactElement, useEffect, useMemo, useRef } from "react";
import { type ArtworkSources, paintPlan, type PixelPalettes } from "./canvas";
import { useTheme } from "../theme/ThemeProvider";
import type { PixelPlan } from "./plan";
import styles from "./pixel.module.css";

export interface PixelCanvasProps {
  plan: PixelPlan | null;
  width: number;
  height: number;
  scale: number;
  sources: ArtworkSources;
}

export function wholeScale(scale: number): number {
  return Math.max(1, Math.round(scale));
}

export function PixelCanvas({
  plan,
  width,
  height,
  scale,
  sources,
}: PixelCanvasProps): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const factor = wholeScale(scale);
  const { color, variants } = useTheme();
  const palettes = useMemo<PixelPalettes>(
    () => ({
      scene: color.pixel,
      figure: color.pixelFigure,
      rim: variants.figureRim === "rim" ? color.pixelFigure.paper : null,
    }),
    [color, variants],
  );

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d") ?? null;
    if (element === null || context === null) {
      return;
    }
    paintPlan(context, plan, factor, palettes, sources);
  }, [plan, factor, sources, palettes]);

  return (
    <canvas
      ref={canvas}
      className={styles["canvas"]}
      width={width * factor}
      height={height * factor}
      data-scale={factor}
      aria-hidden="true"
    />
  );
}
