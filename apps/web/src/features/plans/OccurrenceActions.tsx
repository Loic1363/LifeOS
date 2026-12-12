import type {
  CalendarDateText,
  PlanOccurrence,
  PlanOccurrenceActionFields,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { usePlanActions } from "../../data";
import { Button, DateField, LinkButton, MoreMenu } from "../../ui";
import {
  defaultDoneOn,
  defaultPostponeTo,
  startsToday,
} from "./occurrence-view";
import styles from "./plans.module.css";

export type ActionsLayout = "full" | "compact";

export interface OccurrenceActionsProps {
  occurrence: PlanOccurrence;
  today: CalendarDateText;
  onDay?: CalendarDateText | undefined;
  layout?: ActionsLayout | undefined;
  onStartRoutine?: ((routineId: number) => void) | undefined;
  onActed?: (() => void) | undefined;
}

export interface OccurrenceActionButtonsProps {
  occurrence: PlanOccurrence;
  today: CalendarDateText;
  onDay?: CalendarDateText | undefined;
  layout?: ActionsLayout | undefined;
  onAct: (action: PlanOccurrenceActionFields) => Promise<void>;
  onStartRoutine?: ((routineId: number) => void) | undefined;
}

export const ACTION_FAILED = "That couldn't be saved.";
export const SHOWN_BESIDE_MORE = 2;

type Picking = "done" | "postpone";

type ActionKey =
  "start" | "done" | "anotherDay" | "decline" | "postpone" | "miss" | "reset";

interface OfferedAction {
  readonly key: ActionKey;
  readonly text: string;
  readonly label?: string;
  readonly emphasis: "button" | "link";
  readonly run: () => void;
}

export function moreActionsLabel(title: string): string {
  return `More actions for ${title}`;
}

function ActionControl({
  action,
  pending,
}: {
  action: OfferedAction;
  pending: boolean;
}): ReactElement {
  return action.emphasis === "button" ? (
    <Button disabled={pending && action.key !== "start"} onClick={action.run}>
      {action.text}
    </Button>
  ) : (
    <LinkButton
      {...(action.label === undefined ? {} : { label: action.label })}
      onClick={action.run}
    >
      {action.text}
    </LinkButton>
  );
}

function besideMore(
  actions: readonly OfferedAction[],
): readonly [OfferedAction | undefined, readonly OfferedAction[]] {
  const lead =
    actions.find((action) => action.key === "reset") ??
    actions.find((action) => action.key === "done") ??
    actions[0];
  return [lead, actions.filter((action) => action !== lead)];
}

export function OccurrenceActions({
  occurrence,
  today,
  onDay,
  layout,
  onStartRoutine,
  onActed,
}: OccurrenceActionsProps): ReactElement | null {
  const plans = usePlanActions();
  return (
    <OccurrenceActionButtons
      occurrence={occurrence}
      today={today}
      onDay={onDay}
      layout={layout}
      onStartRoutine={onStartRoutine}
      onAct={async (action) => {
        await plans.act(occurrence.planId, occurrence.dueOn, action);
        onActed?.();
      }}
    />
  );
}

export function OccurrenceActionButtons({
  occurrence,
  today,
  onDay,
  layout = "full",
  onAct,
  onStartRoutine,
}: OccurrenceActionButtonsProps): ReactElement | null {
  const [picking, setPicking] = useState<Picking | null>(null);
  const [pickedDay, setPickedDay] = useState<CalendarDateText | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const { actions, title } = occurrence;
  const can = (action: PlanOccurrence["actions"][number]): boolean =>
    actions.includes(action);
  const doneOn = defaultDoneOn(occurrence, onDay ?? today);
  const postponeTo = defaultPostponeTo(occurrence);
  const within =
    picking === "done" ? occurrence.doneWithin : occurrence.postponeWithin;
  const startable =
    onStartRoutine !== undefined && startsToday(occurrence, today);

  const act = async (action: PlanOccurrenceActionFields): Promise<void> => {
    setPending(true);
    setFailed(false);
    try {
      await onAct(action);
      setPicking(null);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  const pick = (kind: Picking, day: CalendarDateText | null): void => {
    setPicking(kind);
    setPickedDay(day);
  };

  if (actions.length === 0 && !startable) {
    return null;
  }

  const offered: readonly OfferedAction[] = [
    ...(startable && occurrence.routineId !== null
      ? [
          {
            key: "start" as const,
            text: "Start",
            emphasis: "button" as const,
            run: () => {
              onStartRoutine(occurrence.routineId ?? 0);
            },
          },
        ]
      : []),
    ...(can("done") && doneOn !== null
      ? [
          {
            key: "done" as const,
            text: "Done",
            emphasis: "button" as const,
            run: () => {
              void act({ action: "done", doneOn });
            },
          },
        ]
      : []),
    ...(can("done") &&
    occurrence.doneWithin !== null &&
    occurrence.doneWithin.from !== occurrence.doneWithin.to
      ? [
          {
            key: "anotherDay" as const,
            text: "Another day",
            label: `Mark ${title} as done on another day`,
            emphasis: "link" as const,
            run: () => {
              pick("done", doneOn);
            },
          },
        ]
      : []),
    ...(can("decline")
      ? [
          {
            key: "decline" as const,
            text: "Decline",
            label: `Decline ${title}`,
            emphasis: "link" as const,
            run: () => {
              void act({ action: "decline" });
            },
          },
        ]
      : []),
    ...(can("postpone")
      ? [
          {
            key: "postpone" as const,
            text: "Postpone",
            label: `Postpone ${title}`,
            emphasis: "link" as const,
            run: () => {
              pick("postpone", postponeTo);
            },
          },
        ]
      : []),
    ...(can("miss")
      ? [
          {
            key: "miss" as const,
            text: "Not done",
            label: `Mark ${title} as not done`,
            emphasis: "link" as const,
            run: () => {
              void act({ action: "miss" });
            },
          },
        ]
      : []),
    ...(can("reset")
      ? [
          {
            key: "reset" as const,
            text: "Undo",
            label: `Undo for ${title}`,
            emphasis: "link" as const,
            run: () => {
              void act({ action: "reset" });
            },
          },
        ]
      : []),
  ];
  const folds = layout === "compact" && offered.length > SHOWN_BESIDE_MORE;
  const [lead, underMore] = folds ? besideMore(offered) : [undefined, []];

  return (
    <div className={styles["actions"]}>
      {picking === null || within === null || pickedDay === null ? (
        folds && lead !== undefined ? (
          <>
            <ActionControl action={lead} pending={pending} />
            <MoreMenu
              label={moreActionsLabel(title)}
              entries={underMore.map((action) => ({
                kind: "action",
                id: action.key,
                label: action.text,
              }))}
              onChoose={(key) => {
                underMore.find((action) => action.key === key)?.run();
              }}
            />
          </>
        ) : (
          offered.map((action) => (
            <ActionControl key={action.key} action={action} pending={pending} />
          ))
        )
      ) : (
        <>
          <DateField
            label={picking === "done" ? "Done on" : "Postpone to"}
            value={pickedDay}
            min={within.from}
            max={within.to}
            onChange={setPickedDay}
          />
          <Button
            disabled={
              pending ||
              pickedDay < within.from ||
              pickedDay > within.to ||
              (picking === "postpone" && pickedDay === occurrence.plannedOn)
            }
            onClick={() => {
              void act(
                picking === "done"
                  ? { action: "done", doneOn: pickedDay }
                  : { action: "postpone", to: pickedDay },
              );
            }}
          >
            {picking === "done" ? "Mark done" : "Move"}
          </Button>
          <LinkButton
            onClick={() => {
              setPicking(null);
            }}
          >
            Cancel
          </LinkButton>
        </>
      )}
      {failed && (
        <span className={styles["actionFailure"]} role="alert">
          {ACTION_FAILED}
        </span>
      )}
    </div>
  );
}
