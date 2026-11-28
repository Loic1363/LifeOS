import type {
  AreaInsightsResponse,
  CalendarDateText,
  GymExerciseProgress,
  GymRoutine,
  GymWorkout,
} from "@lifeos/contracts";
import { AddIcon } from "@solar-icons/react/linear/add";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { useState, type ReactElement } from "react";
import {
  useAreaInsights,
  useDefaultDay,
  useGymActions,
  periodsSince,
  useFreshStart,
  useGymOverview,
  type TrackedFrom,
  useGymRoutines,
} from "../../data";
import {
  AreaMarker,
  BarChart,
  Button,
  Icon,
  IconButton,
  PageHeader,
  ProgressTrack,
  SelectField,
  areaLabels,
  figureHost,
} from "../../ui";
import { chartInsightOf } from "../areas/insight-view";
import { LoadFailure } from "../areas/LoadFailure";
import { ExerciseFigure } from "./ExerciseFigure";
import styles from "./gym.module.css";
import {
  bestSetText,
  chosenProgress,
  progressOptions,
  recentWorkout,
  routineCard,
  volumeBars,
  volumeSummary,
  volumeTick,
  weekHeadline,
  type RoutineCardView,
} from "./gym-view";
import { RoutinePanel } from "./RoutinePanel";
import { WorkoutPanel } from "./WorkoutPanel";

export interface GymPageProps {
  onStartRoutine: (routineId: number) => void;
  autosaveDelayMilliseconds?: number;
}

type OpenPanel =
  | {
      readonly kind: "workout";
      readonly workout: GymWorkout | null;
      readonly routineId: number | null;
    }
  | { readonly kind: "routine"; readonly routine: GymRoutine | null };

export const NO_ROUTINE_YET =
  "No routine yet. A routine is a list of exercises with planned sets.";
export const NO_WORKOUT_YET = "No workout logged yet";
export const ORDER_FAILED = "The routines couldn't be reordered.";

interface RoutineCardProps {
  card: RoutineCardView;
  first: boolean;
  last: boolean;
  onStart: () => void;
  onLog: () => void;
  onEdit: () => void;
  onMove: (by: -1 | 1) => void;
}

function RoutineCard({
  card,
  first,
  last,
  onStart,
  onLog,
  onEdit,
  onMove,
}: RoutineCardProps): ReactElement {
  const { routine } = card;
  return (
    <li className={styles["routine"]} aria-label={routine.name} {...figureHost}>
      <div className={styles["routineHead"]}>
        <h3 className={styles["routineName"]}>{routine.name}</h3>
        <span className={styles["plannedMoves"]}>
          <IconButton
            icon={<Icon glyph={AltArrowLeftIcon} />}
            label={`Move ${routine.name} earlier`}
            disabled={first}
            onClick={() => {
              onMove(-1);
            }}
          />
          <IconButton
            icon={<Icon glyph={AltArrowRightIcon} />}
            label={`Move ${routine.name} later`}
            disabled={last}
            onClick={() => {
              onMove(1);
            }}
          />
        </span>
      </div>
      <p className={styles["note"]}>
        {card.summary} · {card.lastDone}
      </p>
      <ul className={styles["routineFigures"]}>
        {routine.exercises.map(({ exercise }, index) => (
          <li
            key={exercise.id}
            className={styles["routineFigure"]}
            title={`${card.plan[index]?.name ?? ""} · ${card.plan[index]?.plan ?? ""}`}
          >
            <ExerciseFigure exercise={exercise} />
            <span className={styles["routinePlan"]}>
              {card.plan[index]?.plan}
            </span>
          </li>
        ))}
      </ul>
      <div className={styles["rowActions"]}>
        <Button onClick={onStart}>Start</Button>
        <Button onClick={onLog}>Log</Button>
        <Button onClick={onEdit}>Edit</Button>
      </div>
    </li>
  );
}

interface ProgressProps {
  exercises: readonly GymExerciseProgress[];
  insights: AreaInsightsResponse | undefined;
  trackedFrom: TrackedFrom;
}

function ExerciseProgress({
  exercises,
  insights,
  trackedFrom,
}: ProgressProps): ReactElement | null {
  const [chosenId, setChosenId] = useState<number | null>(null);
  const chosen = chosenProgress(exercises, chosenId);
  if (chosen === null) {
    return null;
  }
  const progress = {
    ...chosen,
    weeks: [...periodsSince(chosen.weeks, trackedFrom)],
  };
  const volumeInsight = chartInsightOf(
    insights,
    "gymVolume",
    progress.exercise.id,
  );
  return (
    <section className={styles["section"]} aria-labelledby="gym-progress-label">
      <div className={styles["sectionHead"]}>
        <h2 id="gym-progress-label" className={styles["sectionLabel"]}>
          Per exercise · 12 weeks
        </h2>
        <SelectField
          label="Exercise"
          value={String(progress.exercise.id)}
          groups={progressOptions(exercises)}
          onChange={(value) => {
            setChosenId(Number(value));
          }}
        />
      </div>
      <div className={styles["progress"]} {...figureHost}>
        <div className={styles["bestSet"]}>
          <ExerciseFigure exercise={progress.exercise} />
          <div className={styles["bestSetText"]}>
            <p className={styles["note"]}>Best set</p>
            <p className={styles["bestSetValue"]}>{bestSetText(progress)}</p>
          </div>
        </div>
        <BarChart
          title={`Weekly volume of ${progress.exercise.name}`}
          summary={volumeSummary(progress)}
          bars={volumeBars(progress)}
          insight={volumeInsight?.insight}
          markedKey={volumeInsight?.markedKey}
          formatTick={volumeTick(progress)}
        />
      </div>
    </section>
  );
}

function movedIds(
  routines: readonly GymRoutine[],
  id: number,
  by: -1 | 1,
): readonly number[] {
  const ids = routines.map((routine) => routine.id);
  const from = ids.indexOf(id);
  const to = from + by;
  const moved = ids[from];
  const other = ids[to];
  if (moved === undefined || other === undefined) {
    return ids;
  }
  ids[from] = other;
  ids[to] = moved;
  return ids;
}

export function GymPage({
  onStartRoutine,
  autosaveDelayMilliseconds,
}: GymPageProps): ReactElement {
  const defaultDay = useDefaultDay();
  const overview = useGymOverview();
  const freshStart = useFreshStart();
  const routines = useGymRoutines();
  const actions = useGymActions();
  const [panel, setPanel] = useState<OpenPanel | null>(null);
  const [panelCount, setPanelCount] = useState(0);
  const [failure, setFailure] = useState<string | undefined>(undefined);
  const today: CalendarDateText | undefined = defaultDay.data?.date;
  const insights = useAreaInsights("gym", today);
  const week =
    overview.data === undefined ? null : weekHeadline(overview.data.week);
  const cards = (routines.data?.routines ?? []).map(routineCard);

  const open = (next: OpenPanel): void => {
    setPanelCount((count) => count + 1);
    setPanel(next);
  };

  const move = async (id: number, by: -1 | 1): Promise<void> => {
    setFailure(undefined);
    try {
      await actions.orderRoutines(
        movedIds(routines.data?.routines ?? [], id, by),
      );
    } catch {
      setFailure(ORDER_FAILED);
    }
  };

  return (
    <div className={styles["page"]}>
      <PageHeader
        icon={<AreaMarker area="gym" size="md" />}
        title={areaLabels.gym}
        actions={
          <Button
            variant="primary"
            icon={<Icon glyph={AddIcon} />}
            disabled={today === undefined}
            onClick={() => {
              open({ kind: "workout", workout: null, routineId: null });
            }}
          >
            Log workout
          </Button>
        }
      >
        {week !== null && (
          <div className={styles["week"]}>
            <p className={styles["weekSessions"]}>{week.sessions}</p>
            <ProgressTrack fraction={week.fraction} valueText={week.sessions} />
            <p className={styles["note"]}>{week.span}</p>
          </div>
        )}
      </PageHeader>
      <LoadFailure
        queries={[defaultDay, overview, routines]}
        message="Couldn't load the gym data"
      />
      {failure !== undefined && (
        <p className={styles["failure"]} role="alert">
          {failure}
        </p>
      )}
      <div className={styles["layout"]}>
        <div className={styles["column"]}>
          <section
            className={styles["section"]}
            aria-labelledby="gym-routines-label"
          >
            <div className={styles["sectionHead"]}>
              <h2 id="gym-routines-label" className={styles["sectionLabel"]}>
                Routines
              </h2>
              <Button
                onClick={() => {
                  open({ kind: "routine", routine: null });
                }}
              >
                New routine
              </Button>
            </div>
            {routines.data !== undefined && cards.length === 0 && (
              <p className={styles["empty"]}>{NO_ROUTINE_YET}</p>
            )}
            <ul className={styles["routines"]}>
              {cards.map((card, index) => (
                <RoutineCard
                  key={card.routine.id}
                  card={card}
                  first={index === 0}
                  last={index === cards.length - 1}
                  onStart={() => {
                    onStartRoutine(card.routine.id);
                  }}
                  onLog={() => {
                    open({
                      kind: "workout",
                      workout: null,
                      routineId: card.routine.id,
                    });
                  }}
                  onEdit={() => {
                    open({ kind: "routine", routine: card.routine });
                  }}
                  onMove={(by) => {
                    void move(card.routine.id, by);
                  }}
                />
              ))}
            </ul>
          </section>
          <ExerciseProgress
            exercises={overview.data?.exercises ?? []}
            insights={insights.data}
            trackedFrom={freshStart.data?.categoryStarts.gym}
          />
        </div>
        <section
          className={styles["section"]}
          aria-labelledby="gym-recent-label"
        >
          <div className={styles["sectionHead"]}>
            <h2 id="gym-recent-label" className={styles["sectionLabel"]}>
              Recent workouts
            </h2>
          </div>
          {overview.data?.recentWorkouts.length === 0 ? (
            <p className={styles["empty"]}>{NO_WORKOUT_YET}</p>
          ) : (
            <ul className={styles["recent"]} aria-label="Recent workouts">
              {(overview.data?.recentWorkouts ?? [])
                .map(recentWorkout)
                .map((recent) => (
                  <li key={recent.workout.id}>
                    <button
                      type="button"
                      className={styles["recentRow"]}
                      aria-label={recent.label}
                      onClick={() => {
                        open({
                          kind: "workout",
                          workout: recent.workout,
                          routineId: null,
                        });
                      }}
                    >
                      <span className={styles["recentDate"]}>
                        {recent.date}
                      </span>
                      <span className={styles["recentTitle"]}>
                        {recent.title}
                      </span>
                      <span className={styles["recentDetail"]}>
                        {recent.size} · {recent.duration}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
      {today !== undefined && (
        <WorkoutPanel
          key={`workout-${String(panelCount)}`}
          open={panel?.kind === "workout"}
          day={today}
          workout={panel?.kind === "workout" ? panel.workout : null}
          routineId={panel?.kind === "workout" ? panel.routineId : null}
          {...(autosaveDelayMilliseconds === undefined
            ? {}
            : { delayMilliseconds: autosaveDelayMilliseconds })}
          onClose={() => {
            setPanel(null);
          }}
        />
      )}
      <RoutinePanel
        key={`routine-${String(panelCount)}`}
        open={panel?.kind === "routine"}
        routine={panel?.kind === "routine" ? panel.routine : null}
        onClose={() => {
          setPanel(null);
        }}
      />
    </div>
  );
}
