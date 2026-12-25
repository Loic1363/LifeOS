import { useState, type CSSProperties, type ReactElement } from "react";
import { studioTabsSizesPx, studioTabsTextStyles } from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartWidth } from "../../charts/use-chart-width";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { StudioFigure } from "../StudioFigure";
import { bubbleLayout } from "./bubble-layout";
import styles from "./PeopleBubbles.module.css";
import { initialOf, personToneOf, type AvatarPerson } from "./PersonAvatar";
import tones from "./person-tones.module.css";

export interface BubblePerson {
  readonly person: AvatarPerson;
  readonly outings: number;
  readonly lead: string;
  readonly valueText: string;
}

export interface BubblesInfo {
  readonly label: string;
  readonly text: string;
}

export interface PeopleBubblesProps {
  title: string;
  summary: string;
  people: readonly BubblePerson[];
  info: BubblesInfo;
  emptyMessage: string;
}

const LARGEST_SHARE = 0.8;
const CHARACTER_WIDTH = 0.62;

export function nameFits(name: string, radius: number): boolean {
  const { sizePx } = studioTabsTextStyles.labelStrong;
  const width = name.length * sizePx * CHARACTER_WIDTH;
  return width <= 2 * radius - studioTabsSizesPx.bubbleNameRoom;
}

export function PeopleBubbles({
  title,
  summary,
  people,
  info,
  emptyMessage,
}: PeopleBubblesProps): ReactElement {
  const [area, width] = useChartWidth();
  const [active, setActive] = useState<number | null>(null);
  const height = studioTabsSizesPx.bubbles;
  const placed = bubbleLayout(
    people.map(({ person, outings }) => ({
      key: String(person.id),
      value: outings,
    })),
    {
      width,
      height,
      gap: studioTabsSizesPx.bubbleGap,
      largestShare: LARGEST_SHARE,
    },
  );
  const byKey = new Map(people.map((one) => [String(one.person.id), one]));
  const pointed = active === null ? undefined : placed[active];
  const pointedPerson =
    pointed === undefined ? undefined : byKey.get(pointed.key);
  return (
    <StudioFigure
      title={title}
      summary={summary}
      revealed={{
        figures: [],
        spoken: [],
        infoLabel: info.label,
        info: info.text,
      }}
    >
      {() => (
        <div ref={area} className={styles["field"]}>
          {people.length === 0 ? (
            <EmptySurface message={emptyMessage} size="sm" />
          ) : (
            <svg
              className={styles["cloud"]}
              width={width}
              height={height}
              viewBox={`0 0 ${String(width)} ${String(height)}`}
              role="group"
              aria-label={title}
              data-part="bubbles"
              data-pointing={active !== null}
              onPointerLeave={() => {
                setActive(null);
              }}
            >
              {placed.map((bubble, order) => {
                const one = byKey.get(bubble.key);
                if (one === undefined) {
                  return null;
                }
                const label = nameFits(one.person.name, bubble.radius)
                  ? one.person.name
                  : initialOf(one.person.name);
                return (
                  <g
                    key={bubble.key}
                    className={`${tones["tone"] ?? ""} ${styles["bubble"] ?? ""}`}
                    data-person={personToneOf(one.person.id)}
                    data-active={order === active}
                    data-part="bubble"
                    tabIndex={0}
                    aria-label={one.valueText}
                    style={{ "--bubble-step": String(order) } as CSSProperties}
                    onPointerEnter={() => {
                      setActive(order);
                    }}
                    onFocus={() => {
                      setActive(order);
                    }}
                    onBlur={() => {
                      setActive(null);
                    }}
                  >
                    <circle
                      className={styles["circle"]}
                      cx={bubble.x}
                      cy={bubble.y}
                      r={bubble.radius}
                    />
                    <text
                      className={styles["name"]}
                      x={bubble.x}
                      y={bubble.y}
                      aria-hidden="true"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
          {pointed !== undefined && pointedPerson !== undefined && (
            <ChartTooltip
              lead={pointedPerson.lead}
              value={pointedPerson.valueText}
              wraps
              x={pointed.x}
              y={pointed.y - pointed.radius}
              plotWidth={width}
            />
          )}
        </div>
      )}
    </StudioFigure>
  );
}
