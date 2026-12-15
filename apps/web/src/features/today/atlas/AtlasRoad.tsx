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
import {
  DayBars,
  LinkButton,
  RouteMap,
  useElementWidth,
  useTheme,
} from "../../../ui";
import {
  NO_MAP_BACKGROUND,
  ROAD_TITLE,
  SHOW_FEWER_STOPS,
  STOPS_SHOWN,
  mapBackgroundOf,
  moreStopsText,
  roadSpanAt,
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
    <div className={styles["map"]}>
      {background === undefined ? (
        <div className={styles["waiting"]} />
      ) : (
        <RouteMap
          background={background}
          lines={route.lines}
          places={route.places}
          label={route.label}
          note={background === null ? NO_MAP_BACKGROUND : undefined}
        />
      )}
    </div>
  );
}

function Stops({ stops }: { stops: readonly RoadStopView[] }): ReactElement {
  const [all, setAll] = useState(false);
  const shown = all ? stops : stops.slice(0, STOPS_SHOWN);
  const hidden = stops.length - STOPS_SHOWN;
  return (
    <div className={styles["stops"]}>
      <ol className={styles["rows"]} aria-label="Stops">
        {shown.map((stop) => (
          <li key={stop.key} className={styles["row"]}>
            <span
              className={styles["stop"]}
              data-named={stop.named}
              title={stop.name}
            >
              {stop.name}
            </span>
            <span className={styles["times"]}>{stop.times}</span>
          </li>
        ))}
      </ol>
      {hidden > 0 && (
        <LinkButton
          onClick={() => {
            setAll(!all);
          }}
        >
          {all ? SHOW_FEWER_STOPS : moreStopsText(hidden)}
        </LinkButton>
      )}
    </div>
  );
}

function Periods({ periods }: { periods: RoadPeriodsView }): ReactElement {
  return (
    <div className={styles["periods"]}>
      <div className={styles["week"]}>
        <h3 className={styles["label"]}>{periods.week}</h3>
        <DayBars label={periods.week} bars={periods.days} />
      </div>
      <dl className={styles["totals"]}>
        {periods.totals.map((total) => (
          <div key={total.name} className={styles["row"]}>
            <dt className={styles["label"]}>{total.name}</dt>
            <dd className={styles["total"]}>{total.distance}</dd>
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
          <div className={styles["map"]}>
            <div className={styles["waiting"]} />
          </div>
          <div className={styles["aside"]}>
            <div className={styles["waiting"]} />
          </div>
        </>
      );
    case "unavailable":
      return <p className={styles["quiet"]}>{view.message}</p>;
    case "empty":
      return (
        <div className={styles["aside"]}>
          <p className={styles["quiet"]}>{view.message}</p>
          <Periods periods={view.periods} />
        </div>
      );
    case "ready":
      return (
        <>
          {view.route !== null && <DayMap route={view.route} />}
          <div className={styles["aside"]}>
            <div>
              <p className={styles["figures"]}>{view.figures}</p>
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
  const [knownNotConfigured] = useState(roadWasNotConfigured);
  const { data: day, isError: failed } = useRoadDay(date);
  const view = useMemo(
    () => roadView({ day, failed, knownNotConfigured, today }),
    [day, failed, knownNotConfigured, today],
  );

  useEffect(() => {
    if (day !== undefined) {
      rememberRoadConfigured(day.state !== "not_configured");
    }
  }, [day]);

  return view.state === "hidden" ? null : (
    <RoadSection state={view.state}>{contentOf(view, date)}</RoadSection>
  );
}

function RoadSection({
  state,
  children,
}: {
  state: RoadView["state"];
  children: ReactNode;
}): ReactElement {
  const headingId = useId();
  const [section, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  return (
    <section
      ref={section}
      className={styles["section"]}
      aria-labelledby={headingId}
      aria-busy={state === "loading"}
      data-state={state}
      data-span={roadSpanAt(width, sizesPx)}
    >
      <h2 id={headingId} className={styles["heading"]}>
        {ROAD_TITLE}
      </h2>
      <div className={styles["content"]}>{children}</div>
    </section>
  );
}
