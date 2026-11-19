import { defaultScale, type ThemeScale } from "../../style";
import { CHEST_CLOSED_FRAME, CHEST_OPEN_FRAME } from "../../ui";

export type ChestTimings = ThemeScale["chestMilliseconds"];

export interface ChestMoment {
  readonly frame: number;
  readonly revealed: boolean;
  readonly counted: number;
  readonly finished: boolean;
}

export function revealedAt(timings: ChestTimings): number {
  return timings.closed + CHEST_OPEN_FRAME * timings.frame;
}

export function countedAt(timings: ChestTimings): number {
  return revealedAt(timings) + timings.count;
}

export function finishedAt(timings: ChestTimings): number {
  return countedAt(timings) + timings.hold;
}

export const REVEALED_AT = revealedAt(defaultScale.chestMilliseconds);
export const COUNTED_AT = countedAt(defaultScale.chestMilliseconds);
export const FINISHED_AT = finishedAt(defaultScale.chestMilliseconds);

export const SETTLED_MOMENT: ChestMoment = {
  frame: CHEST_OPEN_FRAME,
  revealed: true,
  counted: 1,
  finished: true,
};

export function chestMomentAt(
  elapsed: number,
  timings: ChestTimings = defaultScale.chestMilliseconds,
): ChestMoment {
  const sinceClosed = elapsed - timings.closed;
  const revealed = revealedAt(timings);
  return {
    frame:
      sinceClosed < 0
        ? CHEST_CLOSED_FRAME
        : Math.min(
            CHEST_OPEN_FRAME,
            1 + Math.floor(sinceClosed / timings.frame),
          ),
    revealed: elapsed >= revealed,
    counted: Math.min(1, Math.max(0, (elapsed - revealed) / timings.count)),
    finished: elapsed >= finishedAt(timings),
  };
}
