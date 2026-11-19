import { type FocusEvent, type PointerEvent, type ReactElement } from "react";
import { useMemo, useState } from "react";
import { REDUCED_MOTION_QUERY } from "../../style";
import { useMediaQuery } from "../AppShell/use-media-query";
import {
  NO_ARTWORK,
  type PixelArtwork,
  characterArtwork,
} from "../pixel/artwork";
import {
  type CharacterAnimation,
  type CharacterTraits,
  RESTING_TRAITS,
  type StageNumber,
} from "../pixel/character";
import { PixelCanvas } from "../pixel/PixelCanvas";
import styles from "../pixel/pixel.module.css";
import {
  characterArtworkUrls,
  characterSize,
  planCharacter,
} from "../pixel/plan";
import { useArtworkImages } from "../pixel/use-artwork-images";
import { useThemedArtwork } from "../pixel/use-themed-artwork";
import { useTheme } from "../theme/ThemeProvider";
import { useSpriteFrame } from "./use-sprite-frame";

export interface PixelCharacterProps {
  stage: StageNumber;
  scale: number;
  label: string;
  traits?: CharacterTraits;
  withScene?: boolean;
  outline?: boolean;
  artwork?: PixelArtwork;
}

const MOUSE_POINTER = "mouse";
const KEYBOARD_FOCUS = ":focus-visible";

function hasKeyboardFocus(element: Element): boolean {
  try {
    return element.matches(KEYBOARD_FOCUS);
  } catch {
    return true;
  }
}

export function PixelCharacter({
  stage,
  scale,
  label,
  traits = RESTING_TRAITS,
  withScene = false,
  outline = false,
  artwork = NO_ARTWORK,
}: PixelCharacterProps): ReactElement {
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const { spriteMilliseconds } = useTheme().scale;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const { sleep, weight, activity, social, gym, learning } = traits;
  const shown = useMemo(
    () => ({ sleep, weight, activity, social, gym, learning }),
    [sleep, weight, activity, social, gym, learning],
  );

  const still = outline || reducedMotion;
  const animation: CharacterAnimation =
    !still && (hovered || focused || pinned) ? "walk" : "idle";
  const frame = useSpriteFrame(
    animation,
    still
      ? null
      : animation === "walk"
        ? (spriteMilliseconds.walkFrame[activity] ??
          spriteMilliseconds.idleFrame)
        : spriteMilliseconds.idleFrame,
  );

  const themed = useThemedArtwork(artwork);
  const layout = useMemo(() => ({ withScene, outline }), [withScene, outline]);
  const drawn = useMemo(
    () => characterArtwork(themed, stage, shown),
    [themed, stage, shown],
  );
  const { sizes, sources } = useArtworkImages(
    characterArtworkUrls(layout, drawn),
  );
  const plan = useMemo(
    () =>
      planCharacter(
        { stage, traits: shown, animation, frame, ...layout },
        drawn,
        sizes,
      ),
    [stage, shown, animation, frame, layout, drawn, sizes],
  );
  const { width, height } = characterSize(layout);
  const canvas = (
    <PixelCanvas
      plan={plan}
      width={width}
      height={height}
      scale={scale}
      sources={sources}
    />
  );

  if (outline) {
    return (
      <span
        className={styles["picture"]}
        role="img"
        aria-label={label}
        data-stage={stage}
      >
        {canvas}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={styles["control"]}
      aria-label={label}
      aria-pressed={pinned}
      data-stage={stage}
      data-animation={animation}
      data-frame={frame}
      onPointerEnter={(event: PointerEvent) => {
        if (event.pointerType === MOUSE_POINTER) {
          setHovered(true);
        }
      }}
      onPointerLeave={() => {
        setHovered(false);
      }}
      onFocus={(event: FocusEvent<HTMLButtonElement>) => {
        setFocused(hasKeyboardFocus(event.currentTarget));
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onClick={() => {
        setPinned((walking) => !walking);
      }}
    >
      {canvas}
    </button>
  );
}
