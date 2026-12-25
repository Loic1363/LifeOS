import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactElement,
  type RefObject,
} from "react";
import {
  cubicBezierCss,
  studioTabsEasings,
  studioTabsMotionMs,
  studioTabsSizesPx,
} from "../../../style";
import { useMediaQuery } from "../../AppShell/use-media-query";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useThemeMediaQueries } from "../../theme/ThemeProvider";
import type { StageName } from "../StudioBlock";
import type { CounterSlot } from "./CounterFigure";
import { Boxed, type FigureBox } from "./FigureBox";
import styles from "./StageRing.module.css";

export interface RingArc {
  readonly stage: StageName;
  readonly share: number;
  readonly title: string;
  readonly valueText: string;
  readonly shareText: string;
  readonly spoken: string;
}

export interface PlacedArc extends RingArc {
  readonly start: number;
  readonly length: number;
}

export interface StageRingProps {
  title: string;
  label: string;
  arcs: readonly RingArc[];
  slots: readonly CounterSlot[];
  note: string | undefined;
  box: FigureBox | undefined;
  best: string | undefined;
  line: string | undefined;
  replayKey: string;
}

const SIZE = studioTabsSizesPx.ring;
const CENTER = SIZE / 2;
export const RING_RADIUS =
  (SIZE - studioTabsSizesPx.ringDeep - studioTabsSizesPx.ringGrow) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function placedArcsOf(arcs: readonly RingArc[]): readonly PlacedArc[] {
  const shown = arcs.filter(({ share }) => share > 0);
  const total = shown.reduce((sum, { share }) => sum + share, 0);
  let start = 0;
  return shown.map((arc) => {
    const length = total <= 0 ? 0 : arc.share / total;
    const placed = { ...arc, start, length };
    start += length;
    return placed;
  });
}

export function arcDashOf({ start, length }: PlacedArc): {
  readonly dash: number;
  readonly offset: number;
} {
  const gap = studioTabsSizesPx.ringGap;
  return {
    dash: Math.max(0, length * CIRCUMFERENCE - gap),
    offset: -(start * CIRCUMFERENCE + gap / 2),
  };
}

function middleOf({ start, length }: PlacedArc): { x: number; y: number } {
  const angle = (start + length / 2) * 2 * Math.PI - Math.PI / 2;
  return {
    x: CENTER + RING_RADIUS * Math.cos(angle),
    y: CENTER + RING_RADIUS * Math.sin(angle),
  };
}

const pixels = (value: number): string => `${String(value)}px`;

function useArcDrawing(
  ring: RefObject<SVGGElement | null>,
  replayKey: string,
): void {
  const still = useMediaQuery(useThemeMediaQueries().reducedMotion);
  useLayoutEffect(() => {
    const group = ring.current;
    if (still || group === null) {
      return undefined;
    }
    const animations = [
      ...group.querySelectorAll<SVGCircleElement>('[data-part="ring-arc"]'),
    ].flatMap((arc, order) => {
      if (typeof arc.animate !== "function") {
        return [];
      }
      const dash = arc.style.strokeDasharray;
      return [
        arc.animate(
          [
            { strokeDasharray: `0 ${String(CIRCUMFERENCE)}` },
            { strokeDasharray: dash },
          ],
          {
            duration: studioTabsMotionMs.ringDraw,
            delay: order * studioTabsMotionMs.ringStep,
            easing: cubicBezierCss(studioTabsEasings.ringDraw),
            fill: "backwards",
          },
        ),
      ];
    });
    return () => {
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [ring, replayKey, still]);
}

export function StageRing({
  title,
  label,
  arcs,
  slots,
  note,
  box,
  best,
  line,
  replayKey,
}: StageRingProps): ReactElement {
  const group = useRef<SVGGElement>(null);
  const [shown, setShown] = useState<StageName | null>(null);
  const placed = placedArcsOf(arcs);
  const active = placed.find(({ stage }) => stage === shown);
  useArcDrawing(group, replayKey);
  const leave = ({ pointerType }: PointerEvent<SVGElement>): void => {
    if (pointerType !== "touch") {
      setShown(null);
    }
  };
  return (
    <section className={styles["figure"]} data-part="stage-ring">
      <h2 className={styles["title"]}>{title}</h2>
      <div className={styles["body"]}>
        <div className={styles["ring"]}>
          <svg
            className={styles["drawing"]}
            viewBox={`0 0 ${String(SIZE)} ${String(SIZE)}`}
            role="group"
            aria-label={label}
          >
            <circle
              className={styles["track"]}
              cx={CENTER}
              cy={CENTER}
              r={RING_RADIUS}
            />
            <g
              ref={group}
              transform={`rotate(-90 ${String(CENTER)} ${String(CENTER)})`}
            >
              {placed.map((arc) => {
                const { dash, offset } = arcDashOf(arc);
                return (
                  <circle
                    key={arc.stage}
                    className={styles["arc"]}
                    data-part="ring-arc"
                    data-stage={arc.stage}
                    data-active={arc.stage === shown}
                    cx={CENTER}
                    cy={CENTER}
                    r={RING_RADIUS}
                    tabIndex={0}
                    role="img"
                    aria-label={arc.spoken}
                    style={
                      {
                        "--width": pixels(
                          arc.stage === "deep"
                            ? studioTabsSizesPx.ringDeep
                            : studioTabsSizesPx.ringStage,
                        ),
                        strokeDasharray: `${String(dash)} ${String(CIRCUMFERENCE)}`,
                        strokeDashoffset: String(offset),
                      } as CSSProperties
                    }
                    onPointerEnter={() => {
                      setShown(arc.stage);
                    }}
                    onPointerDown={() => {
                      setShown(arc.stage);
                    }}
                    onPointerLeave={leave}
                    onFocus={() => {
                      setShown(arc.stage);
                    }}
                    onBlur={() => {
                      setShown(null);
                    }}
                  />
                );
              })}
            </g>
          </svg>
          <div className={styles["centre"]}>
            <Boxed box={box} keepsOnTap>
              <span className={styles["figureText"]} data-part="ring-figure">
                {slots.map(({ value, unit }, index) => (
                  <span key={index}>
                    {index > 0 && " "}
                    {value}
                    {unit !== "" && (
                      <span className={styles["unit"]}> {unit}</span>
                    )}
                  </span>
                ))}
              </span>
            </Boxed>
            {note !== undefined && (
              <span className={styles["note"]} data-part="ring-note">
                {note}
              </span>
            )}
          </div>
          {active !== undefined && (
            <ChartTooltip
              lead={active.title}
              value={active.valueText}
              detail={active.shareText}
              x={middleOf(active).x}
              y={middleOf(active).y}
              plotWidth={SIZE}
            />
          )}
        </div>
        <div className={styles["aside"]}>
          {best !== undefined && (
            <p className={styles["best"]} data-part="ring-best">
              <span aria-hidden="true">▲ </span>
              {best}
            </p>
          )}
          {line !== undefined && (
            <p className={styles["line"]} data-part="ring-line">
              {line}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
