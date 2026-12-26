import type { CalendarDateText, PlanOccurrence } from "@lifeos/contracts";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from "react";
import { usePlanActions } from "../../../data";
import { areaNames, studioTodayMotionMs, type Wording } from "../../../style";
import {
  AreaMarker,
  ConfettiBurst,
  LinkButton,
  StateMark,
  useElementWidth,
  useReducedMotion,
  useTheme,
  useWording,
  type ScreenPoint,
} from "../../../ui";
import {
  OccurrenceActionButtons,
  type ActionsLayout,
} from "../../plans/OccurrenceActions";
import {
  atlasLineLayoutAt,
  detailOf,
  type AtlasDayListView,
} from "../atlas/atlas-day-list";
import type { DayLine } from "../day-list-model";
import { actionOf, markOf, type DayListHandlers } from "../DayList";
import styles from "./studio-today.module.css";

const ACTIONS_LAYOUT: ActionsLayout = "compact";
const LINE_KEY = "data-line-key";
const CLOSED_GROUP = '[data-group="closed"]';

interface Burst {
  readonly id: number;
  readonly origin: ScreenPoint;
}

interface Departure {
  readonly top: number;
  readonly since: number;
}

export interface StudioDayListProps extends DayListHandlers {
  readonly view: AtlasDayListView | null;
  readonly today: CalendarDateText | undefined;
  readonly agenda: string | null;
  readonly onPlanRoutine?: (() => void) | undefined;
}

interface LineProps extends DayListHandlers {
  readonly line: DayLine;
  readonly today: CalendarDateText;
  readonly ticked: boolean;
  readonly wording: Wording;
  readonly onDone: (line: DayLine, actions: HTMLElement | null) => void;
}

function StudioLine(props: LineProps): ReactElement {
  const { line, today, ticked, wording, onDone } = props;
  const plans = usePlanActions();
  const actionsCell = useRef<HTMLDivElement>(null);
  const occurrenceActionsOf = (
    occurrence: PlanOccurrence,
    layout: ActionsLayout,
  ): ReactElement => (
    <OccurrenceActionButtons
      occurrence={occurrence}
      today={today}
      layout={layout}
      onStartRoutine={props.onStartRoutine}
      onAct={async (action) => {
        if (action.action === "done") {
          onDone(line, actionsCell.current);
        }
        await plans.act(occurrence.planId, occurrence.dueOn, action);
      }}
    />
  );
  const actions =
    line.action === undefined
      ? undefined
      : actionOf(line.action, {
          ...props,
          occurrenceActionsOf,
          actionsLayout: ACTIONS_LAYOUT,
        });
  return (
    <li
      className={styles["line"]}
      aria-label={line.name}
      data-mark={ticked ? "done" : line.mark}
      data-ticked={ticked}
      data-quiet={line.uncounted === true}
      {...{ [LINE_KEY]: line.key }}
    >
      <span className={styles["mark"]}>
        {ticked ? (
          <StateMark state="done" label={line.markLabel} />
        ) : (
          markOf(line)
        )}
      </span>
      <span className={styles["lineName"]}>
        <span className={styles["name"]}>{line.name}</span>
        <span className={styles["timing"]} title={detailOf(line, wording)}>
          {detailOf(line, wording)}
        </span>
      </span>
      <span className={styles["area"]}>
        <AreaMarker area={line.area} />
        <span className={styles["areaLabel"]}>{line.areaLabel}</span>
      </span>
      <div ref={actionsCell} className={styles["actions"]}>
        {actions}
      </div>
    </li>
  );
}

function topOf(element: Element): number {
  return element.getBoundingClientRect().top;
}

function useSlideIntoClosed(
  list: RefObject<HTMLElement | null>,
  departures: RefObject<Map<string, Departure>>,
  onArrived: (key: string) => void,
): void {
  const still = useReducedMotion();
  useLayoutEffect(() => {
    const root = list.current;
    if (root === null) {
      return;
    }
    for (const [key, departure] of departures.current) {
      const line = root.querySelector(`[${LINE_KEY}="${CSS.escape(key)}"]`);
      if (line?.closest(CLOSED_GROUP) == null) {
        if (Date.now() - departure.since > studioTodayMotionMs.lineSlide * 10) {
          departures.current.delete(key);
          onArrived(key);
        }
        continue;
      }
      departures.current.delete(key);
      onArrived(key);
      const moved = departure.top - topOf(line);
      if (!still && moved !== 0 && typeof line.animate === "function") {
        line.animate(
          [
            { transform: `translateY(${String(moved)}px)` },
            { transform: "none" },
          ],
          { duration: studioTodayMotionMs.lineSlide, easing: "ease-out" },
        );
      }
    }
  });
}

export function StudioDayList({
  view,
  today,
  agenda,
  onOpenSection,
  onOpenArea,
  onOpenPlans,
  onStartRoutine,
  onPlanRoutine,
}: StudioDayListProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.today.list;
  const headingId = useId();
  const still = useReducedMotion();
  const [section, width] = useElementWidth();
  const layout = atlasLineLayoutAt(width, useTheme().scale.sizesPx);
  const list = useRef<HTMLDivElement>(null);
  const departures = useRef(new Map<string, Departure>());
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [bursts, setBursts] = useState<readonly Burst[]>([]);
  const nextBurst = useRef(0);

  useSlideIntoClosed(list, departures, (key) => {
    setTicked((before) => {
      const after = new Set(before);
      after.delete(key);
      return after;
    });
  });

  const celebrate = (line: DayLine, actions: HTMLElement | null): void => {
    const row = list.current?.querySelector(
      `[${LINE_KEY}="${CSS.escape(line.key)}"]`,
    );
    if (row != null) {
      departures.current.set(line.key, { top: topOf(row), since: Date.now() });
    }
    setTicked((before) => new Set(before).add(line.key));
    if (still || actions === null) {
      return;
    }
    const box = actions.getBoundingClientRect();
    nextBurst.current += 1;
    const id = nextBurst.current;
    setBursts((before) => [
      ...before,
      { id, origin: { x: box.left + box.width / 2, y: box.top } },
    ]);
  };

  const handlers = { onOpenSection, onOpenArea, onOpenPlans, onStartRoutine };
  return (
    <section
      ref={section}
      className={styles["dayList"]}
      aria-labelledby={headingId}
      data-part="day-list"
      data-layout={layout}
    >
      <div className={styles["listHead"]}>
        <h2 id={headingId} className={styles["heading"]}>
          {view?.heading ?? words.heading}
        </h2>
        {view !== null && (
          <span className={styles["counts"]}>{view.counts}</span>
        )}
        {onOpenPlans !== undefined && (
          <span className={styles["listAction"]}>
            <LinkButton onClick={onOpenPlans}>{words.allRoutines}</LinkButton>
          </span>
        )}
      </div>
      {agenda !== null && (
        <p className={styles["agenda"]} title={agenda}>
          {agenda}
        </p>
      )}
      <div ref={list} className={styles["groups"]}>
        {view !== null && today !== undefined && (
          <>
            {view.emptyNote !== null && (
              <div className={styles["empty"]}>
                <p className={styles["quiet"]}>{view.emptyNote}</p>
                {onPlanRoutine !== undefined && (
                  <LinkButton onClick={onPlanRoutine}>
                    {words.planRoutine}
                  </LinkButton>
                )}
              </div>
            )}
            {view.groups.map((group) => (
              <section
                key={group.key}
                className={styles["group"]}
                aria-label={group.title}
                data-group={group.key}
              >
                <h3 className={styles["groupTitle"]}>{group.title}</h3>
                <ul className={styles["lines"]}>
                  {group.lines.map((line) => (
                    <StudioLine
                      key={line.key}
                      line={line}
                      today={today}
                      ticked={ticked.has(line.key)}
                      wording={wording}
                      onDone={celebrate}
                      {...handlers}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
      {bursts.map((burst) => (
        <ConfettiBurst
          key={burst.id}
          origin={burst.origin}
          areas={areaNames}
          onDone={() => {
            setBursts((before) => before.filter(({ id }) => id !== burst.id));
          }}
        />
      ))}
    </section>
  );
}
