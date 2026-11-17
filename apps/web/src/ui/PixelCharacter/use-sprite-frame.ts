import { useEffect, useState } from "react";
import {
  type CharacterAnimation,
  IDLE_FRAMES,
  WALK_FRAMES,
} from "../pixel/character";

const LOOP_FRAMES: Readonly<Record<CharacterAnimation, number>> = {
  idle: IDLE_FRAMES,
  walk: WALK_FRAMES,
};

interface LoopPosition {
  readonly loop: CharacterAnimation;
  readonly frame: number;
}

export function useSpriteFrame(
  loop: CharacterAnimation,
  frameMilliseconds: number | null,
): number {
  const [position, setPosition] = useState<LoopPosition>({ loop, frame: 0 });

  useEffect(() => {
    if (frameMilliseconds === null) {
      return undefined;
    }
    const timer = setInterval(() => {
      setPosition((previous) => ({
        loop,
        frame:
          ((previous.loop === loop ? previous.frame : 0) + 1) %
          LOOP_FRAMES[loop],
      }));
    }, frameMilliseconds);
    return () => {
      clearInterval(timer);
    };
  }, [loop, frameMilliseconds]);

  return frameMilliseconds !== null && position.loop === loop
    ? position.frame
    : 0;
}
