import { useMemo, type ReactElement } from "react";
import { toolsOf } from "../../../language";
import { studioTodayEasings, studioTodayMotionMs } from "../../../style";
import { useCountUp } from "../../motion/use-count-up";
import { useWording } from "../../wording/WordingProvider";
import { countedFigureOf, countedTextAt } from "./counted-figure";
import styles from "./today-parts.module.css";

const SHARE_STEPS = 1000;

const COUNT_TIMING = {
  durationMs: studioTodayMotionMs.countUp,
  easing: studioTodayEasings.settle,
};

export interface CountUpTextProps {
  readonly text: string;
  readonly plays: boolean;
}

export function CountUpText({ text, plays }: CountUpTextProps): ReactElement {
  const tools = toolsOf(useWording().language);
  const figure = useMemo(() => countedFigureOf(text, tools), [text, tools]);
  const counting = plays && figure !== null;
  const share = useCountUp(SHARE_STEPS, counting, COUNT_TIMING) / SHARE_STEPS;
  if (!counting || share >= 1) {
    return <>{text}</>;
  }
  return (
    <>
      <span className={styles["hidden"]}>{text}</span>
      <span aria-hidden="true">{countedTextAt(figure, share, tools)}</span>
    </>
  );
}
