import type { GymSetAmounts } from "@lifeos/contracts";
import { useEffect, useState, type ReactElement } from "react";
import { useGymActions, useGymRoutineSession } from "../../../data";
import {
  formatExerciseCount,
  formatGymVolume,
  formatLoad,
  formatReps,
  formatSet,
  formatSetAmount,
  formatSetCount,
  formatWorkoutDuration,
  englishWording,
} from "../../../style";
import {
  AreaMarker,
  Button,
  ProgressTrack,
  StretchTimer,
  TextField,
  useNarrowViewport,
  type StretchTimerSlot,
} from "../../../ui";
import { ExerciseFigure } from "../ExerciseFigure";
import {
  amountLabelOf,
  amountUnitOf,
  isWeighted,
  setTextsOf,
} from "../gym-labels";
import { amountsOf, isAmountText, isWeightText } from "../workout-draft";
import styles from "./guided.module.css";
import {
  REST_EXTENSION_SECONDS,
  completeSet,
  currentStep,
  extendRest,
  finishSession,
  nextStep,
  remainingRestSeconds,
  restElapsed,
  skipRest,
  startSession,
  summaryOf,
  workoutOf,
  type GuidedSession,
  type GuidedStep,
  type GuidedSummary,
} from "./guided-session";
import { useCurrentTime } from "./use-current-time";
import {
  useScreenWakeLock,
  type WakeLockProvider,
} from "./use-screen-wake-lock";

export interface GuidedPageProps {
  routineId: number;
  now?: () => Date;
  wakeLock?: () => WakeLockProvider | null;
  onClose: () => void;
}

export const ROUTINE_NOT_LOADED = "The routine couldn't be loaded.";
export const WORKOUT_NOT_SAVED = "The workout couldn't be saved.";
export const SET_INCOMPLETE = "Fill in the set before it is done";
export const ALL_SETS_DONE = "All sets done";
export const WORKOUT_SAVED = "Workout saved";

const SECONDS_PER_MINUTE = 60;

const currentInstant = (): Date => new Date();

function restSlots(seconds: number): readonly StretchTimerSlot[] {
  return [
    { value: String(Math.floor(seconds / SECONDS_PER_MINUTE)), unit: "min" },
    {
      value: String(seconds % SECONDS_PER_MINUTE).padStart(2, "0"),
      unit: "s",
    },
  ];
}

function restReading(seconds: number): string {
  return `Rest, ${String(seconds)} ${seconds === 1 ? "second" : "seconds"} left`;
}

function plannedSetCount(session: GuidedSession): number {
  return session.exercises.reduce(
    (total, guided) => total + guided.sets.length,
    0,
  );
}

function textOf(value: number | null): string {
  return value === null ? "" : String(value);
}

interface SetFormProps {
  step: GuidedStep;
  onDone: (amounts: GymSetAmounts) => void;
}

function SetForm({ step, onDone }: SetFormProps): ReactElement {
  const { exercise, planned } = step;
  const [amount, setAmount] = useState(
    textOf(exercise.measure === "seconds" ? planned.seconds : planned.reps),
  );
  const [weight, setWeight] = useState(textOf(planned.weightKg));
  const [refused, setRefused] = useState(false);
  const typed = amountsOf(exercise, { amount, weight });

  return (
    <div className={styles["setForm"]}>
      <div className={styles["fields"]}>
        <TextField
          label={amountLabelOf(exercise, englishWording)}
          value={amount}
          width="weight"
          scale="display"
          inputMode="numeric"
          suffix={amountUnitOf(exercise, englishWording)}
          onChange={(text) => {
            if (isAmountText(text)) {
              setAmount(text);
            }
          }}
        />
        {isWeighted(exercise) && (
          <TextField
            label="Weight"
            value={weight}
            width="weight"
            scale="display"
            inputMode="decimal"
            suffix="kg"
            onChange={(text) => {
              if (isWeightText(text)) {
                setWeight(text);
              }
            }}
          />
        )}
      </div>
      <p className={styles["setReading"]} role="status">
        {typed === null
          ? refused
            ? SET_INCOMPLETE
            : ""
          : formatSet(setTextsOf(exercise, typed, englishWording))}
      </p>
      <div className={styles["actions"]}>
        <Button
          variant="primary"
          onClick={() => {
            if (typed === null) {
              setRefused(true);
            } else {
              onDone(typed);
            }
          }}
        >
          Done set
        </Button>
      </div>
    </div>
  );
}

function SummaryList({ summary }: { summary: GuidedSummary }): ReactElement {
  const rows: readonly (readonly [string, string])[] = [
    ["Exercises", String(summary.exercises)],
    ["Sets", String(summary.sets)],
    ["Total reps", String(summary.reps)],
    ...(summary.holdSeconds === 0
      ? []
      : ([
          ["Time held", formatGymVolume(summary.holdSeconds, "seconds")],
        ] as const)),
    ["Load lifted", formatLoad(summary.loadKg)],
    ["Duration", formatWorkoutDuration(summary.durationSeconds)],
  ];
  return (
    <dl className={styles["summary"]}>
      {rows.map(([label, value]) => (
        <div key={label} className={styles["summaryRow"]}>
          <dt className={styles["summaryLabel"]}>{label}</dt>
          <dd className={styles["summaryValue"]}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type SaveState = "idle" | "saving" | "failed";

export function GuidedPage({
  routineId,
  now = currentInstant,
  wakeLock,
  onClose,
}: GuidedPageProps): ReactElement {
  const loaded = useGymRoutineSession(routineId);
  const actions = useGymActions();
  const narrow = useNarrowViewport();
  const time = useCurrentTime(now);
  const [session, setSession] = useState<GuidedSession | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [saving, setSaving] = useState<SaveState>("idle");
  const running = session !== null && session.phase.kind !== "summary";
  useScreenWakeLock(running, wakeLock);

  useEffect(() => {
    if (session === null && loaded.data !== undefined) {
      setSession(startSession(loaded.data, now().getTime()));
    }
  }, [loaded.data, now, session]);

  useEffect(() => {
    if (session !== null && restElapsed(session, time) !== session) {
      setSession(restElapsed(session, time));
    }
  }, [session, time]);

  const finish = async (): Promise<void> => {
    if (session === null) {
      return;
    }
    const finishedAt = now().getTime();
    const workout = workoutOf(session, finishedAt);
    if (workout === null) {
      onClose();
      return;
    }
    setSaving("saving");
    try {
      await actions.addWorkout(workout);
      setSaving("idle");
      setLeaving(false);
      setSession(finishSession(session, finishedAt));
    } catch {
      setSaving("failed");
    }
  };

  const leave = (): void => {
    if (session === null || session.done.length === 0) {
      onClose();
    } else {
      setLeaving(true);
    }
  };

  const layout = narrow ? "narrow" : "wide";

  if (session === null) {
    return (
      <div className={styles["screen"]} data-layout={layout}>
        <header className={styles["top"]}>
          <p className={styles["routine"]}>
            <AreaMarker area="gym" size="md" />
            Guided routine
          </p>
          <Button onClick={onClose}>Leave</Button>
        </header>
        <main className={styles["stage"]}>
          {loaded.isError && (
            <p className={styles["failure"]} role="alert">
              {ROUTINE_NOT_LOADED}
            </p>
          )}
        </main>
      </div>
    );
  }

  const step = currentStep(session);
  const upcoming = nextStep(session);
  const resting = remainingRestSeconds(session, time);
  const planned = plannedSetCount(session);
  const summary = summaryOf(session, time);
  const { phase } = session;
  const doneText = `${String(session.done.length)} of ${formatSetCount(planned)} done`;

  return (
    <div className={styles["screen"]} data-layout={layout}>
      <header className={styles["top"]}>
        <p className={styles["routine"]}>
          <AreaMarker area="gym" size="md" />
          {session.routineName}
        </p>
        {phase.kind !== "summary" &&
          (leaving ? (
            <div
              className={styles["leaving"]}
              role="group"
              aria-label="Leave the routine"
            >
              <p className={styles["question"]}>
                Save the {formatSetCount(session.done.length)} done?
              </p>
              <Button
                variant="primary"
                disabled={saving === "saving"}
                onClick={() => {
                  void finish();
                }}
              >
                Save
              </Button>
              <Button variant="danger" onClick={onClose}>
                Discard
              </Button>
              <Button
                onClick={() => {
                  setLeaving(false);
                }}
              >
                Keep going
              </Button>
            </div>
          ) : (
            <Button onClick={leave}>Leave</Button>
          ))}
      </header>
      <main className={styles["stage"]}>
        {saving === "failed" && (
          <p className={styles["failure"]} role="alert">
            {WORKOUT_NOT_SAVED}
          </p>
        )}
        {phase.kind === "set" && step !== null && (
          <section className={styles["exercise"]} aria-label="Current exercise">
            <ExerciseFigure
              exercise={step.exercise}
              size="lg"
              motion="always"
            />
            <div className={styles["panel"]}>
              <p className={styles["position"]}>
                Exercise {String(step.exerciseNumber)} of{" "}
                {String(step.exerciseCount)}
              </p>
              <h1 className={styles["name"]}>{step.exercise.name}</h1>
              <p className={styles["setCount"]}>
                Set {String(step.setNumber)} of {String(step.setCount)}
              </p>
              <SetForm
                key={`${String(step.exerciseIndex)}-${String(step.setIndex)}`}
                step={step}
                onDone={(amounts) => {
                  setSession(completeSet(session, amounts, now().getTime()));
                }}
              />
            </div>
          </section>
        )}
        {phase.kind === "rest" && upcoming !== null && (
          <section className={styles["exercise"]} aria-label="Rest">
            <ExerciseFigure
              exercise={upcoming.exercise}
              size="lg"
              motion="never"
            />
            <div className={styles["panel"]}>
              <p className={styles["position"]}>Rest</p>
              <StretchTimer
                label={restReading(resting)}
                slots={restSlots(resting)}
              />
              <div className={styles["actions"]}>
                <Button
                  onClick={() => {
                    setSession(extendRest(session));
                  }}
                >
                  +{String(REST_EXTENSION_SECONDS)} s
                </Button>
                <Button
                  onClick={() => {
                    setSession(skipRest(session));
                  }}
                >
                  Skip
                </Button>
              </div>
              <p className={styles["next"]}>
                Next: {upcoming.exercise.name} · Set{" "}
                {String(upcoming.setNumber)} of {String(upcoming.setCount)} ·{" "}
                {formatSet(
                  setTextsOf(
                    upcoming.exercise,
                    upcoming.planned,
                    englishWording,
                  ),
                )}
              </p>
            </div>
          </section>
        )}
        {(phase.kind === "complete" || phase.kind === "summary") && (
          <section
            className={styles["ending"]}
            aria-label={
              phase.kind === "summary" ? WORKOUT_SAVED : ALL_SETS_DONE
            }
          >
            <h1 className={styles["name"]}>
              {phase.kind === "summary" ? WORKOUT_SAVED : ALL_SETS_DONE}
            </h1>
            <SummaryList summary={summary} />
            <ul className={styles["doneList"]} aria-label="Sets done">
              {session.exercises
                .map(({ exercise }) => ({
                  exercise,
                  sets: session.done.filter(
                    (set) => set.exercise.id === exercise.id,
                  ),
                }))
                .filter(({ sets }) => sets.length > 0)
                .map(({ exercise, sets }) => (
                  <li key={exercise.id} className={styles["doneRow"]}>
                    <span className={styles["doneName"]}>{exercise.name}</span>
                    <span className={styles["doneSets"]}>
                      {sets
                        .map((set) =>
                          [
                            formatSetAmount(
                              setTextsOf(exercise, set, englishWording),
                            ),
                            ...(set.weightKg === null
                              ? []
                              : [`${String(set.weightKg)} kg`]),
                          ].join(" · "),
                        )
                        .join(", ")}
                    </span>
                  </li>
                ))}
            </ul>
            <div className={styles["actions"]}>
              {phase.kind === "summary" ? (
                <Button variant="primary" onClick={onClose}>
                  Close
                </Button>
              ) : (
                <Button
                  variant="primary"
                  disabled={saving === "saving"}
                  onClick={() => {
                    void finish();
                  }}
                >
                  Finish
                </Button>
              )}
            </div>
          </section>
        )}
      </main>
      {(phase.kind === "set" || phase.kind === "rest") && (
        <footer className={styles["bottom"]}>
          <div className={styles["progress"]}>
            <p className={styles["progressText"]}>
              {doneText} · {formatExerciseCount(session.exercises.length)} ·{" "}
              {formatReps(summary.reps)}
            </p>
            <ProgressTrack
              fraction={planned === 0 ? 0 : session.done.length / planned}
              valueText={doneText}
              label="Sets done"
            />
          </div>
          <Button
            disabled={saving === "saving"}
            onClick={() => {
              void finish();
            }}
          >
            Finish
          </Button>
        </footer>
      )}
    </div>
  );
}
