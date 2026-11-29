import type {
  CalendarDateText,
  PlanOccurrence,
  PlanOccurrenceActionFields,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { usePlanActions } from "../../data";
import { Button, DateField, LinkButton } from "../../ui";
import {
  defaultDoneOn,
  defaultPostponeTo,
  startsToday,
} from "./occurrence-view";
import styles from "./plans.module.css";

export interface OccurrenceActionsProps {
  occurrence: PlanOccurrence;
  today: CalendarDateText;
  onStartRoutine?: ((routineId: number) => void) | undefined;
  onActed?: (() => void) | undefined;
}

export interface OccurrenceActionButtonsProps {
  occurrence: PlanOccurrence;
  today: CalendarDateText;
  onAct: (action: PlanOccurrenceActionFields) => Promise<void>;
  onStartRoutine?: ((routineId: number) => void) | undefined;
}

export const ACTION_FAILED = "That couldn't be saved.";

type Picking = "done" | "postpone";

export function OccurrenceActions({
  occurrence,
  today,
  onStartRoutine,
  onActed,
}: OccurrenceActionsProps): ReactElement | null {
  const plans = usePlanActions();
  return (
    <OccurrenceActionButtons
      occurrence={occurrence}
      today={today}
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
  const doneOn = defaultDoneOn(occurrence, today);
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

  return (
    <div className={styles["actions"]}>
      {picking === null || within === null || pickedDay === null ? (
        <>
          {startable && occurrence.routineId !== null && (
            <Button
              onClick={() => {
                onStartRoutine(occurrence.routineId ?? 0);
              }}
            >
              Start
            </Button>
          )}
          {can("done") && doneOn !== null && (
            <Button
              disabled={pending}
              onClick={() => {
                void act({ action: "done", doneOn });
              }}
            >
              Done
            </Button>
          )}
          {can("done") &&
            occurrence.doneWithin !== null &&
            occurrence.doneWithin.from !== occurrence.doneWithin.to && (
              <LinkButton
                label={`Mark ${title} as done on another day`}
                onClick={() => {
                  pick("done", doneOn);
                }}
              >
                Another day
              </LinkButton>
            )}
          {can("decline") && (
            <LinkButton
              label={`Decline ${title}`}
              onClick={() => {
                void act({ action: "decline" });
              }}
            >
              Decline
            </LinkButton>
          )}
          {can("postpone") && (
            <LinkButton
              label={`Postpone ${title}`}
              onClick={() => {
                pick("postpone", postponeTo);
              }}
            >
              Postpone
            </LinkButton>
          )}
          {can("miss") && (
            <LinkButton
              label={`Mark ${title} as not done`}
              onClick={() => {
                void act({ action: "miss" });
              }}
            >
              Not done
            </LinkButton>
          )}
          {can("reset") && (
            <LinkButton
              label={`Undo for ${title}`}
              onClick={() => {
                void act({ action: "reset" });
              }}
            >
              Undo
            </LinkButton>
          )}
        </>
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
