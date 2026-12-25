import { useRef, type CSSProperties, type ReactElement } from "react";
import { studioTabsMotionMs, studioTabsRadiiPx } from "../../../style";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { shareOf } from "../column-slots";
import { StudioFigure } from "../StudioFigure";
import styles from "./PeopleBars.module.css";
import { PersonAvatar, personToneOf, type AvatarPerson } from "./PersonAvatar";
import tones from "./person-tones.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";

export interface PersonBar {
  readonly person: AvatarPerson;
  readonly value: number;
  readonly valueLabel: string;
  readonly valueText: string;
}

export interface PeopleBarsProps {
  title: string;
  summary: string;
  people: readonly PersonBar[];
  emptyMessage: string;
}

export function PeopleBars({
  title,
  summary,
  people,
  emptyMessage,
}: PeopleBarsProps): ReactElement {
  const field = useRef<HTMLUListElement>(null);
  const highest = Math.max(0, ...people.map(({ value }) => value));
  useBarGrowth(field, {
    side: "left",
    step: studioTabsMotionMs.weekGrowStep,
    corner: studioTabsRadiiPx.mini,
    replayKey: people.map(({ person }) => person.id).join(","),
  });
  return (
    <StudioFigure title={title} summary={summary}>
      {() =>
        people.length === 0 ? (
          <EmptySurface message={emptyMessage} size="sm" />
        ) : (
          <ul ref={field} className={styles["rows"]} data-part="people-bars">
            {people.map(({ person, value, valueLabel, valueText }, order) => (
              <li
                key={person.id}
                className={styles["row"]}
                aria-label={valueText}
                data-part="person-bar"
              >
                <PersonAvatar person={person} />
                <span className={styles["track"]} aria-hidden="true">
                  <span
                    className={`${tones["tone"] ?? ""} ${styles["fill"] ?? ""}`}
                    data-person={personToneOf(person.id)}
                    {...{ [GROWN_ATTRIBUTE]: order }}
                    style={
                      {
                        "--share": String(shareOf(value, highest)),
                      } as CSSProperties
                    }
                  />
                </span>
                <span className={styles["value"]} aria-hidden="true">
                  {valueLabel}
                </span>
              </li>
            ))}
          </ul>
        )
      }
    </StudioFigure>
  );
}
