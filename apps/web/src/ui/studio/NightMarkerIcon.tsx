import { StarIcon } from "@solar-icons/react/bold/star";
import { SunIcon } from "@solar-icons/react/bold/sun";
import { UsersGroupTwoRoundedIcon } from "@solar-icons/react/bold/users-group-two-rounded";
import { WineglassIcon } from "@solar-icons/react/bold/wineglass";
import type { ReactElement } from "react";
import type { IconGlyph } from "../Icon/Icon";

export type NightMarker = "star" | "sun" | "people" | "glass";

export const NIGHT_MARKERS: readonly NightMarker[] = [
  "star",
  "sun",
  "people",
  "glass",
];

const GLYPHS: Readonly<Record<NightMarker, IconGlyph>> = {
  star: StarIcon,
  sun: SunIcon,
  people: UsersGroupTwoRoundedIcon,
  glass: WineglassIcon,
};

export function NightMarkerIcon({
  marker,
  className,
}: {
  marker: NightMarker;
  className?: string | undefined;
}): ReactElement {
  const Glyph = GLYPHS[marker];
  return (
    <Glyph
      className={className}
      aria-hidden="true"
      focusable="false"
      data-part="night-marker"
      data-marker={marker}
    />
  );
}
