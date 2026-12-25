import { useRef, type CSSProperties, type ReactElement } from "react";
import { studioTabsMotionMs, studioTabsRadiiPx } from "../../../style";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { StudioFigure } from "../StudioFigure";
import { PersonAvatar, type AvatarPerson } from "./PersonAvatar";
import styles from "./QuietPeople.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";

export interface QuietPerson {
  readonly person: AvatarPerson;
  readonly daysText: string;
  readonly share: number;
  readonly long: boolean;
  readonly valueText: string;
}

export interface QuietPeopleProps {
  title: string;
  summary: string;
  people: readonly QuietPerson[];
  info: { readonly label: string; readonly text: string };
  emptyMessage: string;
}

export function QuietPeople({
  title,
  summary,
  people,
  info,
  emptyMessage,
}: QuietPeopleProps): ReactElement {
  const field = useRef<HTMLUListElement>(null);
  useBarGrowth(field, {
    side: "left",
    step: studioTabsMotionMs.weekGrowStep,
    corner: studioTabsRadiiPx.mini,
    replayKey: people.map(({ person }) => person.id).join(","),
  });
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
      {() =>
        people.length === 0 ? (
          <EmptySurface message={emptyMessage} size="sm" />
        ) : (
          <ul ref={field} className={styles["cards"]} data-part="quiet-people">
            {people.map(
              ({ person, daysText, share, long, valueText }, order) => (
                <li
                  key={person.id}
                  className={styles["card"]}
                  aria-label={valueText}
                  data-part="quiet-person"
                >
                  <PersonAvatar person={person} />
                  <span className={styles["name"]} aria-hidden="true">
                    {person.name}
                  </span>
                  <span className={styles["days"]} aria-hidden="true">
                    {daysText}
                  </span>
                  <span className={styles["track"]} aria-hidden="true">
                    <span
                      className={styles["fill"]}
                      data-long={long}
                      {...{ [GROWN_ATTRIBUTE]: order }}
                      style={{ "--share": String(share) } as CSSProperties}
                    />
                  </span>
                </li>
              ),
            )}
          </ul>
        )
      }
    </StudioFigure>
  );
}
