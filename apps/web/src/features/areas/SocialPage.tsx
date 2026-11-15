import type { ReactElement } from "react";
import {
  daysEndingOn,
  useDaySummaries,
  useDefaultDay,
  usePeopleSeen,
} from "../../data";
import {
  AreaMarker,
  areaLabels,
  EmptySurface,
  PageHeader,
  RecordList,
} from "../../ui";
import styles from "./areas.module.css";
import { LoadFailure } from "./LoadFailure";
import {
  outingRows,
  PEOPLE_SEEN_DAYS,
  peopleSeenRows,
  SOCIAL_DAYS,
} from "./social-view";

export function SocialPage(): ReactElement {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const summaries = useDaySummaries(
    today === undefined ? undefined : daysEndingOn(today, SOCIAL_DAYS),
  );
  const peopleSeen = usePeopleSeen();
  const outings =
    summaries.data === undefined ? undefined : outingRows(summaries.data.days);
  const people =
    peopleSeen.data === undefined
      ? undefined
      : peopleSeenRows(peopleSeen.data.people);

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<AreaMarker area="social" size="md" />}
        title={areaLabels.social}
      />
      <LoadFailure
        queries={[defaultDay, summaries, peopleSeen]}
        message="Couldn't load the outings"
      />
      <section className={styles["section"]} aria-labelledby="people-label">
        <h2 id="people-label" className={styles["sectionLabel"]}>
          People seen · last {PEOPLE_SEEN_DAYS} days
        </h2>
        {people !== undefined &&
          (people.length === 0 ? (
            <EmptySurface
              message={`Nobody noted in the last ${String(PEOPLE_SEEN_DAYS)} days`}
            />
          ) : (
            <ul className={styles["people"]} aria-label="People seen">
              {people.map((person) => (
                <li key={person.key} className={styles["person"]}>
                  {person.text}
                </li>
              ))}
            </ul>
          ))}
      </section>
      <section className={styles["section"]} aria-labelledby="outings-label">
        <h2 id="outings-label" className={styles["sectionLabel"]}>
          Outings · last {SOCIAL_DAYS} days
        </h2>
        {outings !== undefined &&
          (outings.length === 0 ? (
            <EmptySurface
              message={`No outing in the last ${String(SOCIAL_DAYS)} days`}
            />
          ) : (
            <RecordList label="Outings" items={outings} />
          ))}
      </section>
    </div>
  );
}
