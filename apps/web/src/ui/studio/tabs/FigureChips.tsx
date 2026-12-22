import { ArrowDownIcon } from "@solar-icons/react/linear/arrow-down";
import { ArrowUpIcon } from "@solar-icons/react/linear/arrow-up";
import type { ReactElement } from "react";
import { Icon } from "../../Icon/Icon";
import styles from "./FigureChips.module.css";

export type ChipTone = "coral" | "green" | "neutral";

export interface FigureChip {
  readonly text: string;
  readonly tone: ChipTone;
  readonly direction?: "up" | "down" | undefined;
}

export const MOST_CHIPS = 2;

const ARROWS = { up: ArrowUpIcon, down: ArrowDownIcon } as const;

export function FigureChips({
  chips,
}: {
  chips: readonly FigureChip[];
}): ReactElement | null {
  if (chips.length === 0) {
    return null;
  }
  return (
    <span className={styles["chips"]}>
      {chips.slice(0, MOST_CHIPS).map((chip) => (
        <span
          key={chip.text}
          className={styles["chip"]}
          data-tone={chip.tone}
          data-part="chip"
        >
          {chip.direction !== undefined && (
            <Icon glyph={ARROWS[chip.direction]} size="sm" />
          )}
          {chip.text}
        </span>
      ))}
    </span>
  );
}
