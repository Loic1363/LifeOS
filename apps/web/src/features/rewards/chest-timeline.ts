import { chestMilliseconds } from "../../style";
import { CHEST_CLOSED_FRAME, CHEST_OPEN_FRAME } from "../../ui";

export interface ChestMoment {
  readonly frame: number;
  readonly revealed: boolean;
  readonly counted: number;
  readonly finished: boolean;
}

export const REVEALED_AT =
  chestMilliseconds.closed + CHEST_OPEN_FRAME * chestMilliseconds.frame;
export const COUNTED_AT = REVEALED_AT + chestMilliseconds.count;
export const FINISHED_AT = COUNTED_AT + chestMilliseconds.hold;

export const SETTLED_MOMENT: ChestMoment = {
  frame: CHEST_OPEN_FRAME,
  revealed: true,
  counted: 1,
  finished: true,
};

export function chestMomentAt(elapsed: number): ChestMoment {
  const sinceClosed = elapsed - chestMilliseconds.closed;
  return {
    frame:
      sinceClosed < 0
        ? CHEST_CLOSED_FRAME
        : Math.min(
            CHEST_OPEN_FRAME,
            1 + Math.floor(sinceClosed / chestMilliseconds.frame),
          ),
    revealed: elapsed >= REVEALED_AT,
    counted: Math.min(
      1,
      Math.max(0, (elapsed - REVEALED_AT) / chestMilliseconds.count),
    ),
    finished: elapsed >= FINISHED_AT,
  };
}
