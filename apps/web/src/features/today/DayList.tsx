import type { CalendarDateText, PlanOccurrence } from "@lifeos/contracts";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { CalendarMinimalisticIcon } from "@solar-icons/react/linear/calendar-minimalistic";
import { PenIcon } from "@solar-icons/react/linear/pen";
import type { ReactElement, ReactNode } from "react";
import type { AreaName, Wording } from "../../style";
import {
  AreaChip,
  Button,
  GroupedList,
  Icon,
  IconButton,
  LinkButton,
  ListGroup,
  ListLine,
  ListNote,
  ProgressTrack,
  StateMark,
  StatusChip,
  WatchMark,
  useNarrowViewport,
  useWording,
} from "../../ui";
import type { EntrySection } from "../daily-entry/EntryPanel";
import {
  OccurrenceActions,
  type ActionsLayout,
} from "../plans/OccurrenceActions";
import type { DayList as DayListView } from "./day-list";
import type { DayLine, DayLineAction } from "./day-list-model";
import styles from "./today.module.css";

export interface DayListHandlers {
  onOpenSection: (section: EntrySection) => void;
  onOpenArea?: ((area: AreaName) => void) | undefined;
  onOpenPlans?: (() => void) | undefined;
  onStartRoutine?: ((routineId: number) => void) | undefined;
  occurrenceActionsOf?:
    | ((occurrence: PlanOccurrence, layout: ActionsLayout) => ReactNode)
    | undefined;
}

export interface DayListProps extends DayListHandlers {
  list: DayListView;
  today: CalendarDateText;
}

export interface DayLineProps extends DayListHandlers {
  line: DayLine;
  today: CalendarDateText;
  actionsLayout: ActionsLayout;
  wording: Wording;
}

export function markOf({ mark, markLabel }: DayLine): ReactElement {
  if (mark === "watch") {
    return <WatchMark label={markLabel} />;
  }
  if (mark === "upcoming") {
    return (
      <span className={styles["upcomingMark"]} title={markLabel}>
        <Icon glyph={CalendarMinimalisticIcon} />
      </span>
    );
  }
  return <StateMark state={mark} label={markLabel} />;
}

export function actionOf(
  action: DayLineAction,
  {
    today,
    onOpenSection,
    onOpenArea,
    onOpenPlans,
    onStartRoutine,
    occurrenceActionsOf,
    actionsLayout,
    wording,
  }: DayLineProps,
): ReactNode {
  const words = wording.messages.today.list;
  switch (action.kind) {
    case "occurrence":
      return occurrenceActionsOf !== undefined ? (
        occurrenceActionsOf(action.occurrence, actionsLayout)
      ) : (
        <OccurrenceActions
          occurrence={action.occurrence}
          today={today}
          layout={actionsLayout}
          onStartRoutine={onStartRoutine}
        />
      );
    case "log":
      return (
        <Button
          label={action.label}
          onClick={() => {
            onOpenSection(action.section);
          }}
        >
          {words.log}
        </Button>
      );
    case "edit":
      return (
        <IconButton
          icon={<Icon glyph={PenIcon} />}
          label={action.label}
          onClick={() => {
            onOpenSection(action.section);
          }}
        />
      );
    case "area":
      return onOpenArea === undefined ? undefined : (
        <IconButton
          icon={<Icon glyph={AltArrowRightIcon} />}
          label={action.label}
          onClick={() => {
            onOpenArea(action.area);
          }}
        />
      );
    case "plans":
      return onOpenPlans === undefined ? undefined : (
        <LinkButton onClick={onOpenPlans}>{words.allRoutines}</LinkButton>
      );
  }
}

function Line(props: DayLineProps): ReactElement {
  const { line } = props;
  const actions =
    line.action === undefined ? undefined : actionOf(line.action, props);
  return (
    <ListLine
      mark={markOf(line)}
      name={line.name}
      area={
        <AreaChip
          area={line.area}
          label={line.areaLabel}
          squareOnlyWhenNarrow
        />
      }
      value={line.value}
      flagged={line.flagged === true}
      {...(line.progress === undefined
        ? {}
        : {
            progress: (
              <ProgressTrack
                fraction={line.progress.fraction}
                valueText={line.progress.text}
                label={props.wording.messages.today.progressOf(line.name)}
              />
            ),
          })}
      {...(line.chip === undefined
        ? {}
        : {
            chip: (
              <StatusChip tone={line.chip.tone}>{line.chip.text}</StatusChip>
            ),
          })}
      {...(line.context === undefined ? {} : { context: line.context })}
      {...(actions === undefined || actions === null ? {} : { actions })}
      quiet={line.uncounted === true}
    />
  );
}

export function DayList({
  list,
  today,
  ...handlers
}: DayListProps): ReactElement {
  const wording = useWording();
  const actionsLayout: ActionsLayout = useNarrowViewport() ? "compact" : "full";
  return (
    <GroupedList>
      {list.groups.length === 0 && <ListNote>{list.emptyNote}</ListNote>}
      {list.groups.map((group) => (
        <ListGroup
          key={group.key}
          tone={group.key}
          title={group.title}
          count={group.count}
        >
          {group.lines.map((line) => (
            <Line
              key={line.key}
              line={line}
              today={today}
              actionsLayout={actionsLayout}
              wording={wording}
              {...handlers}
            />
          ))}
        </ListGroup>
      ))}
    </GroupedList>
  );
}
