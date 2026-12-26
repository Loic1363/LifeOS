import { useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { createPortal } from "react-dom";
import {
  cubicBezierCss,
  studioTodayCounts,
  studioTodayEasings,
  studioTodayMotionMs,
  studioTodaySizesPx,
  type AreaName,
} from "../../../style";
import type { ScreenPoint } from "../../RouteMap/route-geometry";
import { StudioScope } from "../StudioScope";
import styles from "./today-parts.module.css";

const FULL_TURN_DEGREES = 720;

export interface ConfettiPiece {
  readonly area: AreaName;
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  readonly duration: number;
}

export function confettiPieces(
  areas: readonly AreaName[],
  random: () => number,
): readonly ConfettiPiece[] {
  const sizes = studioTodaySizesPx;
  const motion = studioTodayMotionMs;
  const reach = sizes.confettiFarthest - sizes.confettiNearest;
  return Array.from({ length: studioTodayCounts.confetti }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const distance = sizes.confettiNearest + random() * reach;
    return {
      area: areas[index % areas.length] ?? "body",
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance - sizes.confettiLift,
      turn: random() * FULL_TURN_DEGREES,
      duration: motion.confettiLeast + random() * motion.confettiMore,
    };
  });
}

export interface ConfettiBurstProps {
  readonly origin: ScreenPoint;
  readonly areas: readonly AreaName[];
  readonly onDone: () => void;
}

export function ConfettiBurst({
  origin,
  areas,
  onDone,
}: ConfettiBurstProps): ReactElement {
  const field = useRef<HTMLDivElement>(null);
  const pieces = useMemo(() => confettiPieces(areas, Math.random), [areas]);
  const done = useRef(onDone);
  done.current = onDone;

  useLayoutEffect(() => {
    const element = field.current;
    const easing = cubicBezierCss(studioTodayEasings.settle);
    const animations = [
      ...(element?.querySelectorAll<HTMLElement>("[data-piece]") ?? []),
    ].flatMap((piece, index) => {
      const shape = pieces[index];
      if (shape === undefined || typeof piece.animate !== "function") {
        return [];
      }
      return [
        piece.animate(
          [
            { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
            {
              transform: `translate(${String(shape.x)}px, ${String(shape.y)}px) rotate(${String(shape.turn)}deg)`,
              opacity: 0,
            },
          ],
          { duration: shape.duration, easing, fill: "forwards" },
        ),
      ];
    });
    if (animations.length === 0) {
      done.current();
      return undefined;
    }
    let ended = false;
    void Promise.all(animations.map((animation) => animation.finished))
      .then(() => {
        if (!ended) {
          done.current();
        }
      })
      .catch(() => undefined);
    return () => {
      ended = true;
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [pieces]);

  return createPortal(
    <StudioScope look="today" className={styles["confettiScope"]}>
      <div
        ref={field}
        className={styles["confetti"]}
        data-part="confetti"
        aria-hidden="true"
        style={{ left: origin.x, top: origin.y }}
      >
        {pieces.map((piece, index) => (
          <i
            key={String(index)}
            className={styles["piece"]}
            data-piece=""
            data-area={piece.area}
          />
        ))}
      </div>
    </StudioScope>,
    document.body,
  );
}
