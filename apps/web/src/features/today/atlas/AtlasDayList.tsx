import type { CalendarDateText } from "@lifeos/contracts";
import { useId, type ReactElement } from "react";
import {
  AreaMarker,
  LinkButton,
  ProgressTrack,
  StatusChip,
  useElementWidth,
  useTheme,
  useWording,
} from "../../../ui";
import type { ActionsLayout } from "../../plans/OccurrenceActions";
import type { DayLine } from "../day-list-model";
import { actionOf, markOf, type DayListHandlers } from "../DayList";
import type { TodayDayProps } from "../today-frame";
import {
  atlasDayList,
  atlasLineLayoutAt,
  detailOf,
  type AtlasDayGroup,
} from "./atlas-day-list";
import styles from "./atlas-day-list.module.css";
import type { Wording } from "../../../style";

interface AtlasLineProps extends DayListHandlers {
  readonly line: DayLine;
  readonly today: CalendarDateText;
  readonly actionsLayout: ActionsLayout;
  readonly wording: Wording;
}

function AtlasLine(props: AtlasLineProps): ReactElement {
  const { line } = props;
  const actions =
    line.action === undefined ? undefined : actionOf(line.action, props);
  return (
    <li
      className={styles["line"]}
      aria-label={line.name}
      data-mark={line.mark}
      data-quiet={line.uncounted === true}
    >
      <span className={styles["mark"]}>{markOf(line)}</span>
      <span className={styles["name"]}>{line.name}</span>
      <span className={styles["area"]}>
        <AreaMarker area={line.area} />
        <span className={styles["areaLabel"]}>{line.areaLabel}</span>
      </span>
      <span className={styles["detail"]} title={detailOf(line, props.wording)}>
        <span className={styles["detailText"]}>
          <span
            className={styles["value"]}
            data-flagged={line.flagged === true}
          >
            {line.value}
          </span>
          {line.context !== undefined && (
            <span className={styles["context"]}>
              {props.wording.messages.today.list.contextSeparator}
              {line.context}
            </span>
          )}
        </span>
        {line.progress !== undefined && (
          <span className={styles["progress"]}>
            <ProgressTrack
              fraction={line.progress.fraction}
              valueText={line.progress.text}
              label={props.wording.messages.today.progressOf(line.name)}
            />
          </span>
        )}
        {line.chip !== undefined && (
          <StatusChip tone={line.chip.tone}>{line.chip.text}</StatusChip>
        )}
      </span>
      <div className={styles["actions"]}>{actions}</div>
    </li>
  );
}

function AtlasGroup({
  group,
  ...lineProps
}: Omit<AtlasLineProps, "line"> & {
  readonly group: AtlasDayGroup;
}): ReactElement {
  const titleId = useId();
  return (
    <section
      className={styles["group"]}
      aria-labelledby={titleId}
      data-group={group.key}
    >
      <h3 id={titleId} className={styles["groupTitle"]}>
        {group.title}
      </h3>
      <ul className={styles["lines"]} aria-labelledby={titleId}>
        {group.lines.map((line) => (
          <AtlasLine key={line.key} line={line} {...lineProps} />
        ))}
      </ul>
    </section>
  );
}

export function AtlasDayList({
  list,
  agenda,
  today,
  day,
  onOpenSection,
  onOpenArea,
  onOpenPlans,
  onStartRoutine,
  onPlanRoutine,
}: TodayDayProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.today.list;
  const headingId = useId();
  const [sheet, width] = useElementWidth();
  const { sizesPx } = useTheme().scale;
  const layout = atlasLineLayoutAt(width, sizesPx);
  const view =
    list === null || day === undefined
      ? null
      : atlasDayList(list, day.date, wording);
  const handlers = { onOpenSection, onOpenArea, onOpenPlans, onStartRoutine };
  return (
    <section
      ref={sheet}
      className={styles["section"]}
      aria-labelledby={headingId}
      data-layout={layout}
    >
      <div className={styles["head"]}>
        <h2 id={headingId} className={styles["heading"]}>
          {view?.heading ?? words.heading}
        </h2>
        {view !== null && (
          <span className={styles["counts"]}>{view.counts}</span>
        )}
        {onOpenPlans !== undefined && (
          <span className={styles["action"]}>
            <LinkButton onClick={onOpenPlans}>{words.allRoutines}</LinkButton>
          </span>
        )}
      </div>
      {agenda !== null && (
        <p className={styles["agenda"]} title={agenda}>
          {agenda}
        </p>
      )}
      {view !== null && today !== undefined && (
        <div className={styles["groups"]}>
          {view.emptyNote !== null && (
            <div className={styles["empty"]}>
              <p className={styles["emptyNote"]}>{view.emptyNote}</p>
              {onPlanRoutine !== undefined && (
                <LinkButton onClick={onPlanRoutine}>
                  {words.planRoutine}
                </LinkButton>
              )}
            </div>
          )}
          {view.groups.map((group) => (
            <AtlasGroup
              key={group.key}
              group={group}
              today={today}
              actionsLayout={layout === "folded" ? "compact" : "lead"}
              wording={wording}
              {...handlers}
            />
          ))}
        </div>
      )}
    </section>
  );
}
