import { useEffect, useMemo, useState } from "react";
import { easingOf } from "../../style";
import { useMediaQuery } from "../AppShell/use-media-query";
import { useTheme, useThemeMediaQueries } from "../theme/ThemeProvider";

export function useCountUp(target: number, play: boolean): number {
  const { scale } = useTheme();
  const reducedMotion = useMediaQuery(useThemeMediaQueries().reducedMotion);
  const duration = scale.motionMilliseconds.countUp;
  const ease = useMemo(
    () => easingOf(scale.easings.decelerate),
    [scale.easings.decelerate],
  );
  const animate = play && !reducedMotion;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!animate) {
      return undefined;
    }
    let frame = 0;
    let start: number | null = null;
    const step = (time: number): void => {
      start ??= time;
      const progress = Math.min(1, (time - start) / duration);
      setShown(Math.round(target * ease(progress)));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [animate, target, duration, ease]);

  return animate ? shown : target;
}
