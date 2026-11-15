import type { Icon as SolarIcon } from "@solar-icons/react/lib/types";
import type { ReactElement } from "react";
import styles from "./Icon.module.css";

export type IconGlyph = SolarIcon;

export interface IconProps {
  glyph: IconGlyph;
  size?: "md" | "sm";
}

export function Icon({ glyph: Glyph, size = "md" }: IconProps): ReactElement {
  return (
    <Glyph className={styles["icon"]} data-size={size} aria-hidden="true" />
  );
}
