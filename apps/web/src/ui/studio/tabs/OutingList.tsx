import type { CSSProperties, ReactElement } from "react";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { StudioFigure } from "../StudioFigure";
import styles from "./OutingList.module.css";
import { PersonAvatar, type AvatarPerson } from "./PersonAvatar";

export interface ListedOuting {
  readonly key: string;
  readonly dateText: string;
  readonly description: string;
  readonly people: readonly AvatarPerson[];
  readonly peopleText: string;
}

export interface OutingListProps {
  title: string;
  outings: readonly ListedOuting[];
  emptyMessage: string;
  mostAvatars: number;
  othersLabel: (count: number) => string;
}

export function OutingList({
  title,
  outings,
  emptyMessage,
  mostAvatars,
  othersLabel,
}: OutingListProps): ReactElement {
  return (
    <StudioFigure title={title} summary={title}>
      {() =>
        outings.length === 0 ? (
          <EmptySurface message={emptyMessage} size="sm" />
        ) : (
          <ul className={styles["list"]} data-part="outing-list">
            {outings.map((outing, order) => {
              const shown = outing.people.slice(0, mostAvatars);
              const others = outing.people.length - shown.length;
              return (
                <li
                  key={outing.key}
                  className={styles["outing"]}
                  data-part="listed-outing"
                  style={{ "--order": String(order) } as CSSProperties}
                >
                  <span className={styles["words"]}>
                    <span className={styles["date"]}>{outing.dateText}</span>
                    <span className={styles["description"]}>
                      {outing.description}
                    </span>
                  </span>
                  <span
                    className={styles["faces"]}
                    role="list"
                    aria-label={outing.peopleText}
                  >
                    {shown.map((person) => (
                      <span key={person.id} role="listitem">
                        <PersonAvatar person={person} size="small" />
                      </span>
                    ))}
                    {others > 0 && (
                      <span
                        role="listitem"
                        className={styles["others"]}
                        aria-label={othersLabel(others)}
                      >
                        +{others}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )
      }
    </StudioFigure>
  );
}
