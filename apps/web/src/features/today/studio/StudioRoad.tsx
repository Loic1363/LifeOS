import type { CalendarDateText, RoadDayResponse } from "@lifeos/contracts";
import {
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useRoadDay, useRoadMap } from "../../../data";
import {
  CountUpText,
  RouteMap,
  RouteOverlay,
  StudioWeekBars,
  useWording,
  type RouteLine,
} from "../../../ui";
import {
  mapBackgroundOf,
  roadView,
  type RoadRouteView,
  type RoadView,
} from "../atlas/atlas-road";
import {
  rememberRoadConfigured,
  roadWasNotConfigured,
} from "../atlas/road-memory";
import { roadRow, todayPlacesOf, type RoadRow } from "./studio-road";
import styles from "./studio-today.module.css";
import type { Wording } from "../../../style";

export interface StudioRoadProps {
  readonly date: CalendarDateText | undefined;
  readonly today: CalendarDateText | undefined;
  readonly plays: boolean;
}

function DayMap({
  route,
  day,
  plays,
}: {
  route: RoadRouteView;
  day: RoadDayResponse | undefined;
  plays: boolean;
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.today.road;
  const map = useRoadMap(true);
  const answer = map.isError ? ({ state: "missing" } as const) : map.data;
  const background = useMemo(
    () =>
      answer === undefined
        ? undefined
        : mapBackgroundOf(answer, window.location.origin),
    [answer],
  );
  const stops = day?.state === "ready" ? day.stops : [];
  const places = useMemo(
    () => todayPlacesOf(route.lines, stops, wording),
    [route.lines, stops, wording],
  );
  const placeNames = useMemo(() => places.map((place) => place.name), [places]);
  const lines: readonly RouteLine[] = route.lines;
  return (
    <div className={styles["map"]} data-part="road-map">
      {background === undefined ? (
        <div className={styles["waiting"]} />
      ) : (
        <RouteMap
          background={background}
          lines={lines}
          places={places}
          placeNames={placeNames}
          routeApart
          label={route.label}
          note={background === null ? words.noMapBackground : undefined}
          overlay={(project) => (
            <RouteOverlay
              lines={lines}
              places={places}
              project={project}
              plays={plays}
            />
          )}
        />
      )}
    </div>
  );
}

function RoadFigures({
  row,
  plays,
}: {
  row: RoadRow;
  plays: boolean;
}): ReactElement {
  return (
    <div className={styles["roadRow"]} data-part="road-row">
      {row.figures.map((figure) => (
        <p key={figure.key} className={styles["roadFigure"]}>
          <span className={styles["roadValue"]}>
            <CountUpText text={figure.value} plays={plays} />
            {figure.unit !== null && (
              <span className={styles["roadUnit"]}> {figure.unit}</span>
            )}
          </span>
          <span className={styles["roadLabel"]}>{figure.label}</span>
        </p>
      ))}
      <div className={styles["roadWeek"]}>
        <StudioWeekBars label={row.weekName} bars={row.bars} plays={plays} />
      </div>
      <dl className={styles["roadTotals"]}>
        {row.totals.map((total) => (
          <div key={total.key} className={styles["roadTotal"]}>
            <dt className={styles["roadLabel"]}>{total.name}</dt>
            <dd className={styles["roadDistance"]}>{total.distance}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function contentOf(
  view: Exclude<RoadView, { state: "hidden" }>,
  day: RoadDayResponse | undefined,
  plays: boolean,
  wording: Wording,
): ReactNode {
  switch (view.state) {
    case "loading":
      return (
        <>
          <div className={styles["map"]} data-part="road-map">
            <div className={styles["waiting"]} />
          </div>
          <div className={styles["waitingRow"]} />
        </>
      );
    case "unavailable":
      return <p className={styles["quiet"]}>{view.message}</p>;
    case "empty":
      return (
        <>
          <div className={styles["noDrive"]} data-part="no-drive">
            <p className={styles["quiet"]}>{view.message}</p>
          </div>
          {day?.state === "empty" && (
            <RoadFigures row={roadRow(day, wording)} plays={plays} />
          )}
        </>
      );
    case "ready":
      return (
        <>
          {view.route !== null && (
            <DayMap route={view.route} day={day} plays={plays} />
          )}
          {day?.state === "ready" && (
            <RoadFigures row={roadRow(day, wording)} plays={plays} />
          )}
        </>
      );
  }
}

export function StudioRoad({
  date,
  today,
  plays,
}: StudioRoadProps): ReactElement | null {
  const wording = useWording();
  const headingId = useId();
  const [knownNotConfigured] = useState(roadWasNotConfigured);
  const { data: day, isError: failed } = useRoadDay(date);
  const view = useMemo(
    () => roadView({ day, failed, knownNotConfigured, today }, wording),
    [day, failed, knownNotConfigured, today, wording],
  );

  useEffect(() => {
    if (day !== undefined) {
      rememberRoadConfigured(day.state !== "not_configured");
    }
  }, [day]);

  if (view.state === "hidden") {
    return null;
  }
  return (
    <section
      className={styles["road"]}
      aria-labelledby={headingId}
      aria-busy={view.state === "loading"}
      data-part="road"
      data-state={view.state}
    >
      <h2 id={headingId} className={styles["heading"]}>
        {wording.messages.today.road.title}
      </h2>
      {contentOf(view, day, plays, wording)}
    </section>
  );
}
