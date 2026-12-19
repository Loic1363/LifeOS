import type { CalendarDateText } from "@lifeos/contracts";
import {
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useRoadDay, useRoadMap } from "../../../data";
import { DayBars, LinkButton, RouteMap, useWording } from "../../../ui";
import {
  STOPS_SHOWN,
  mapBackgroundOf,
  roadView,
  type RoadPeriodsView,
  type RoadRouteView,
  type RoadStopView,
  type RoadView,
} from "./atlas-road";
import styles from "./atlas-road.module.css";
import { rememberRoadConfigured, roadWasNotConfigured } from "./road-memory";

export interface AtlasRoadProps {
  readonly date: CalendarDateText | undefined;
  readonly today: CalendarDateText | undefined;
}

function DayMap({ route }: { route: RoadRouteView }): ReactElement {
  const words = useWording().messages.today.road;
  const map = useRoadMap(true);
  const answer = map.isError ? ({ state: "missing" } as const) : map.data;
  const background = useMemo(
    () =>
      answer === undefined
        ? undefined
        : mapBackgroundOf(answer, window.location.origin),
    [answer],
  );
  return (
    <div className={styles["map"]} data-part="road-map">
      {background === undefined ? (
        <div className={styles["waiting"]} />
      ) : (
        <RouteMap
          background={background}
          lines={route.lines}
          places={route.places}
          label={route.label}
          note={background === null ? words.noMapBackground : undefined}
        />
      )}
    </div>
  );
}

function Stops({ stops }: { stops: readonly RoadStopView[] }): ReactElement {
  const words = useWording().messages.today.road;
  const [all, setAll] = useState(false);
  const shown = all ? stops : stops.slice(0, STOPS_SHOWN);
  const hidden = stops.length - STOPS_SHOWN;
  return (
    <div className={styles["stops"]}>
      <ol className={styles["rows"]} aria-label={words.stops}>
        {shown.map((stop) => (
          <li key={stop.key} className={styles["row"]}>
            <span
              className={styles["name"]}
              data-named={stop.named}
              title={stop.name}
            >
              {stop.name}
            </span>
            <span className={styles["value"]}>{stop.times}</span>
          </li>
        ))}
      </ol>
      {hidden > 0 && (
        <LinkButton
          onClick={() => {
            setAll(!all);
          }}
        >
          {all ? words.showFewer : words.showMore(hidden)}
        </LinkButton>
      )}
    </div>
  );
}

function Periods({ periods }: { periods: RoadPeriodsView }): ReactElement {
  return (
    <div className={styles["periods"]}>
      <div className={styles["week"]}>
        <h3 className={styles["weekName"]}>{periods.week}</h3>
        <DayBars label={periods.week} bars={periods.days} />
      </div>
      <dl className={styles["rows"]}>
        {periods.totals.map((total) => (
          <div key={total.name} className={styles["row"]}>
            <dt className={styles["name"]}>{total.name}</dt>
            <dd className={styles["value"]}>{total.distance}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function contentOf(
  view: Exclude<RoadView, { state: "hidden" }>,
  date: CalendarDateText | undefined,
): ReactNode {
  switch (view.state) {
    case "loading":
      return (
        <>
          <div className={styles["map"]} data-part="road-map">
            <div className={styles["waiting"]} />
          </div>
          <div className={styles["details"]}>
            <div className={styles["waitingDetails"]} />
          </div>
        </>
      );
    case "unavailable":
      return <p className={styles["quiet"]}>{view.message}</p>;
    case "empty":
      return (
        <>
          <p className={styles["quiet"]}>{view.message}</p>
          <Periods periods={view.periods} />
        </>
      );
    case "ready":
      return (
        <>
          {view.route !== null && <DayMap route={view.route} />}
          <div className={styles["details"]}>
            <div className={styles["row"]}>
              <p className={styles["value"]}>{view.figures}</p>
              <p className={styles["quiet"]}>{view.drives}</p>
            </div>
            {view.stops.length > 0 && <Stops key={date} stops={view.stops} />}
            <Periods periods={view.periods} />
          </div>
        </>
      );
  }
}

export function AtlasRoad({
  date,
  today,
}: AtlasRoadProps): ReactElement | null {
  const wording = useWording();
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

  return view.state === "hidden" ? null : (
    <RoadSection state={view.state} holdsMap={holdsMap(view)}>
      {contentOf(view, date)}
    </RoadSection>
  );
}

function holdsMap(view: RoadView): boolean {
  return (
    view.state === "loading" || (view.state === "ready" && view.route !== null)
  );
}

function RoadSection({
  state,
  holdsMap: withMap,
  children,
}: {
  state: RoadView["state"];
  holdsMap: boolean;
  children: ReactNode;
}): ReactElement {
  const { title } = useWording().messages.today.road;
  const headingId = useId();
  return (
    <section
      className={styles["section"]}
      aria-labelledby={headingId}
      aria-busy={state === "loading"}
      data-state={state}
      data-map={withMap}
    >
      <h2 id={headingId} className={styles["heading"]}>
        {title}
      </h2>
      <div className={styles["content"]}>{children}</div>
    </section>
  );
}
