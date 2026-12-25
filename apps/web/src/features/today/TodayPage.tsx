import type { CalendarDateText } from "@lifeos/contracts";
import { AddIcon } from "@solar-icons/react/linear/add";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { useState, type ReactElement } from "react";
import {
  addDays,
  earlierOf,
  isBefore,
  isoWeekOf,
  lastWeightBefore,
  toLocalDate,
  useAlcoholFreeStretch,
  useFreshStart,
  useDay,
  useDaySummaries,
  useDefaultDay,
  useGarminActivities,
  useGarminDays,
  useGoals,
  useGymDay,
  useGymOverview,
  useLearningDay,
  useOccurrences,
  usePlanDay,
  useRecords,
  useRunningWeeks,
  useScore,
  useScoreHistory,
  useStreak,
  useWeekProgress,
  useWeightPlan,
  weekDaysEndingOn,
  weeksEndingOn,
  weightHistoryRange,
} from "../../data";
import type { AreaName } from "../../style";
import {
  AlertBanner,
  Button,
  DateField,
  Icon,
  PillButton,
  PillGroup,
  useWording,
} from "../../ui";
import {
  EntryPanel,
  type EntryFocus,
  type EntrySection,
} from "../daily-entry/EntryPanel";
import { SaveStatusNote } from "../autosave/SaveStatusNote";
import { useDayEntry } from "../daily-entry/use-day-entry";
import { useOpenGoals } from "../goals/GoalsPanelProvider";
import { dayAgenda } from "./day-agenda";
import { dayKpis } from "./day-kpis";
import { dayList } from "./day-list";
import { useEntrance } from "./entrance";
import { garminHistoryRange, garminKpis, withGarminKpis } from "./garmin-kpis";
import { SCORE_HISTORY_WEEKS } from "./hero";
import styles from "./today.module.css";
import { TodayFrame } from "./TodayFrame";
import { RUNNING_CHART_WEEKS, weekRecap } from "./week-recap";

interface OpenPanel {
  readonly section: EntrySection;
  readonly focus?: EntryFocus;
}

const LAST_DRINK_PANEL: OpenPanel = { section: "drinks", focus: "lastDrink" };
const OUTINGS_PANEL: OpenPanel = { section: "outings" };

function requestedPanel(
  editLastDrinkOn: CalendarDateText | null,
  logOuting: boolean,
): OpenPanel | null {
  if (editLastDrinkOn !== null) {
    return LAST_DRINK_PANEL;
  }
  return logOuting ? OUTINGS_PANEL : null;
}

export interface TodayPageProps {
  autosaveDelayMilliseconds?: number;
  now?: () => Date;
  onStartRoutine?: (routineId: number) => void;
  onOpenArea?: (area: AreaName) => void;
  onOpenPlans?: () => void;
  onPlanRoutine?: () => void;
  editLastDrinkOn?: CalendarDateText | null;
  logOuting?: boolean;
}

const currentTime = (): Date => new Date();

export function TodayPage({
  autosaveDelayMilliseconds,
  now = currentTime,
  onStartRoutine,
  onOpenArea,
  onOpenPlans,
  onPlanRoutine,
  editLastDrinkOn = null,
  logOuting = false,
}: TodayPageProps = {}): ReactElement {
  const wording = useWording();
  const { formats } = wording;
  const words = wording.messages.today;
  const [chosenDay, setChosenDay] = useState<CalendarDateText | null>(
    editLastDrinkOn,
  );
  const [panel, setPanel] = useState<OpenPanel | null>(() =>
    requestedPanel(editLastDrinkOn, logOuting),
  );

  const defaultDay = useDefaultDay();
  const latestDay = defaultDay.data?.date;
  const selectedDay =
    latestDay === undefined
      ? undefined
      : earlierOf(chosenDay ?? latestDay, latestDay);

  const day = useDay(selectedDay);
  const learningDay = useLearningDay(selectedDay);
  const gymDay = useGymDay(selectedDay);
  const gymOverview = useGymOverview();
  const planDay = usePlanDay(selectedDay);
  const summaries = useDaySummaries(
    selectedDay === undefined || latestDay === undefined
      ? undefined
      : weightHistoryRange(selectedDay, latestDay),
  );
  const goals = useGoals();
  const streak = useStreak();
  const selectedWeek =
    selectedDay === undefined ? undefined : isoWeekOf(selectedDay);
  const week = useWeekProgress(selectedWeek, selectedDay);
  const plan = useWeightPlan();
  const garminDays = useGarminDays(
    selectedDay === undefined ? undefined : garminHistoryRange(selectedDay),
  );
  const dayRuns = useGarminActivities(
    selectedDay === undefined
      ? undefined
      : { from: selectedDay, to: selectedDay },
    true,
  );
  const runningWeeks = useRunningWeeks(
    selectedDay === undefined
      ? undefined
      : weeksEndingOn(selectedDay, RUNNING_CHART_WEEKS),
  );
  const records = useRecords();
  const stretch = useAlcoholFreeStretch();
  const freshStart = useFreshStart();
  const score = useScore();
  const scoreHistory = useScoreHistory(
    latestDay === undefined
      ? undefined
      : weekDaysEndingOn(latestDay, SCORE_HISTORY_WEEKS),
  );
  const dayOccurrences = useOccurrences(
    selectedDay === undefined
      ? undefined
      : { from: selectedDay, to: selectedDay },
  );
  const agenda = dayAgenda(dayOccurrences.data?.occurrences, selectedDay);
  const openGoals = useOpenGoals();
  const entry = useDayEntry(
    day.data,
    autosaveDelayMilliseconds === undefined
      ? {}
      : { delayMilliseconds: autosaveDelayMilliseconds },
  );

  const onLatestDay = selectedDay === latestDay;
  const queries = [
    defaultDay,
    day,
    summaries,
    goals,
    streak,
    week,
    plan,
    garminDays,
    dayRuns,
    runningWeeks,
    records,
    stretch,
    score,
    scoreHistory,
  ];
  const loadFailed = queries.some((query) => query.isError);
  const entrance = useEntrance(
    now,
    queries.every((query) => query.data !== undefined),
  );

  const goTo = (target: CalendarDateText): void => {
    entry.flush();
    setChosenDay(target);
    setPanel((open) => (open === null ? null : { section: open.section }));
  };

  const editLastDrink = (lastDrinkDay: CalendarDateText): void => {
    entry.flush();
    setChosenDay(lastDrinkDay);
    setPanel(LAST_DRINK_PANEL);
  };

  const goBy = (days: number): void => {
    if (selectedDay !== undefined) {
      goTo(addDays(selectedDay, days));
    }
  };

  const closePanel = (): void => {
    entry.flush();
    setPanel(null);
  };

  const retryLoading = (): void => {
    for (const query of queries) {
      if (query.isError) {
        void query.refetch();
      }
    }
  };

  const earlierWeight =
    selectedDay === undefined || summaries.data === undefined
      ? null
      : lastWeightBefore(summaries.data.days, selectedDay);

  const kpis = withGarminKpis(
    dayKpis(
      {
        day: day.data,
        goals: goals.data,
        week: week.data,
        streak: streak.data,
        today: latestDay,
      },
      wording,
    ),
    garminKpis(
      {
        days: garminDays.data?.days,
        selectedDay,
        today: latestDay,
      },
      wording,
    ),
  );
  const shownDay = day.data?.date;
  const list = dayList(
    {
      day: day.data,
      today: latestDay,
      planDay: planDay.data,
      gymWeek: gymOverview.data?.week,
      runningWeek: runningWeeks.data?.weeks.at(-1),
      goals: goals.data,
      runs: dayRuns.data?.activities.filter(
        (activity) => activity.date === shownDay,
      ),
      learning:
        learningDay.data?.date === shownDay ? learningDay.data : undefined,
      gym: gymDay.data?.date === shownDay ? gymDay.data : undefined,
      records: records.data,
    },
    wording,
  );

  return (
    <div className={styles["page"]}>
      <header className={styles["header"]}>
        <h1 className={styles["date"]}>
          {selectedDay === undefined
            ? words.title
            : formats.formatCapitalized(
                formats.formatDate(toLocalDate(selectedDay)),
              )}
        </h1>
        <PillGroup label={words.dayGroup}>
          <PillButton
            label={words.previousDay}
            icon={<Icon glyph={AltArrowLeftIcon} />}
            disabled={selectedDay === undefined}
            onClick={() => {
              goBy(-1);
            }}
          />
          <PillButton
            label={words.goToToday}
            text={words.title}
            disabled={latestDay === undefined}
            onClick={() => {
              if (latestDay !== undefined) {
                goTo(latestDay);
              }
            }}
          />
          <PillButton
            label={words.nextDay}
            icon={<Icon glyph={AltArrowRightIcon} />}
            disabled={selectedDay === undefined || onLatestDay}
            onClick={() => {
              goBy(1);
            }}
          />
        </PillGroup>
        {selectedDay !== undefined && latestDay !== undefined && (
          <DateField
            label={words.jumpToDay}
            value={selectedDay}
            max={latestDay}
            onChange={(target) => {
              if (!isBefore(latestDay, target)) {
                goTo(target);
              }
            }}
          />
        )}
        <div className={styles["actions"]}>
          {panel === null && entry.status === "failed" && (
            <SaveStatusNote entry={entry} />
          )}
          <Button
            variant="primary"
            icon={<Icon glyph={AddIcon} />}
            disabled={day.data === undefined}
            onClick={() => {
              setPanel({ section: "body" });
            }}
          >
            {words.logDay}
          </Button>
        </div>
      </header>

      {loadFailed && (
        <AlertBanner
          message={words.loadFailed}
          action={{
            label: wording.messages.common.retry,
            onClick: retryLoading,
          }}
        />
      )}

      <div
        className={styles["content"]}
        data-figures="proportional"
        data-entrance={entrance}
      >
        <TodayFrame
          hero={{
            score: score.data,
            history: scoreHistory.data,
            buildUp: freshStart.data?.scoreBuildUp,
            stretch: stretch.data,
            plan: plan.data,
            records: records.data,
            today: latestDay,
            kpis,
            entrance,
            now,
            onEditLastDrink: editLastDrink,
            onOpenArea,
          }}
          week={{
            recap: weekRecap(
              {
                week: week.data,
                plan: plan.data,
                goals: goals.data,
                runningWeeks: runningWeeks.data?.weeks,
                today: latestDay,
              },
              wording,
            ),
            isoWeek: selectedWeek,
            through: selectedDay,
            today: latestDay,
            onEditGoals: openGoals,
          }}
          day={{
            list,
            agenda,
            today: latestDay,
            day: day.data,
            learning:
              learningDay.data?.date === shownDay
                ? learningDay.data
                : undefined,
            gym: gymDay.data?.date === shownDay ? gymDay.data : undefined,
            onOpenSection: (section) => {
              setPanel({ section });
            },
            onOpenArea,
            onOpenPlans,
            onStartRoutine,
            onPlanRoutine,
          }}
        />
      </div>

      <EntryPanel
        open={panel !== null}
        entry={entry}
        context={{
          today: latestDay,
          earlierWeight,
          alcoholDay: day.data?.totals,
          alcoholWeek:
            week.data === undefined
              ? undefined
              : {
                  drinks: week.data.comparison.current.drinks,
                  limitDrinks: week.data.alcohol.limitDrinks,
                },
        }}
        startSection={panel?.section ?? "body"}
        {...(panel?.focus === undefined ? {} : { startFocus: panel.focus })}
        canGoToNextDay={!onLatestDay}
        now={now}
        {...(autosaveDelayMilliseconds === undefined
          ? {}
          : { learningDelayMilliseconds: autosaveDelayMilliseconds })}
        {...(onStartRoutine === undefined ? {} : { onStartRoutine })}
        onPreviousDay={() => {
          goBy(-1);
        }}
        onNextDay={() => {
          goBy(1);
        }}
        onClose={closePanel}
      />
    </div>
  );
}
