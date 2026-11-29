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
  useLearningDay,
  useOccurrences,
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
import { formatDate, type AreaName } from "../../style";
import {
  AlertBanner,
  Button,
  DateField,
  DayTile,
  HeroCard,
  Icon,
  KpiCard,
  MilestoneCard,
  PillButton,
  PillGroup,
  TrendChart,
} from "../../ui";
import {
  EntryPanel,
  type EntryFocus,
  type EntrySection,
} from "../daily-entry/EntryPanel";
import { SaveStatusNote } from "../autosave/SaveStatusNote";
import { useDayEntry } from "../daily-entry/use-day-entry";
import { useOpenGoals } from "../goals/GoalsPanelProvider";
import { AlcoholFreeTimer } from "./AlcoholFreeTimer";
import { dayAgenda } from "./day-agenda";
import { dayKpis } from "./day-kpis";
import { arrangedTiles, dayTiles, type DayTileView } from "./day-tiles";
import { useEntrance } from "./entrance";
import { garminHistoryRange, garminKpis, withGarminKpis } from "./garmin-kpis";
import { hero, SCORE_HISTORY_WEEKS } from "./hero";
import { milestoneCard } from "./milestone";
import styles from "./today.module.css";
import { TodayPlans } from "./TodayPlans";
import { useDayRowArrangement } from "./use-day-row-arrangement";
import { RUNNING_CHART_WEEKS, weekRecap } from "./week-recap";
import { WeekRecap } from "./WeekRecap";

interface OpenPanel {
  readonly section: EntrySection;
  readonly focus?: EntryFocus;
}

const LAST_DRINK_PANEL: OpenPanel = { section: "drinks", focus: "lastDrink" };

interface DayTileItemProps {
  tile: DayTileView;
  onOpenSection: (section: EntrySection) => void;
  onOpenArea: ((area: AreaName) => void) | undefined;
}

function opening({
  tile,
  onOpenSection,
  onOpenArea,
}: DayTileItemProps): (() => void) | undefined {
  const { opens } = tile;
  if (opens.kind === "section") {
    return () => {
      onOpenSection(opens.section);
    };
  }
  return onOpenArea === undefined
    ? undefined
    : () => {
        onOpenArea(opens.area);
      };
}

function DayTileItem(props: DayTileItemProps): ReactElement {
  const { tile } = props;
  const onOpen = opening(props);
  return (
    <li
      className={styles["tileSlot"]}
      data-span={tile.acrossColumns === true ? "full" : "one"}
      data-lines={tile.singleLines === true ? "single" : "wrap"}
    >
      <DayTile
        title={tile.title}
        {...(tile.area === undefined ? {} : { area: tile.area })}
        {...(tile.value === undefined ? {} : { value: tile.value })}
        {...(tile.detail === undefined ? {} : { detail: tile.detail })}
        {...(tile.empty === undefined ? {} : { empty: tile.empty })}
        {...(tile.singleLines === true ? { lines: "single" as const } : {})}
        {...(tile.fullText === undefined ? {} : { tooltip: tile.fullText })}
        {...(onOpen === undefined ? {} : { openLabel: tile.openLabel, onOpen })}
      />
    </li>
  );
}

export interface TodayPageProps {
  autosaveDelayMilliseconds?: number;
  now?: () => Date;
  onStartRoutine?: (routineId: number) => void;
  onOpenArea?: (area: AreaName) => void;
  onOpenPlans?: () => void;
  editLastDrinkOn?: CalendarDateText | null;
}

const currentTime = (): Date => new Date();

export function TodayPage({
  autosaveDelayMilliseconds,
  now = currentTime,
  onStartRoutine,
  onOpenArea,
  onOpenPlans,
  editLastDrinkOn = null,
}: TodayPageProps = {}): ReactElement {
  const [chosenDay, setChosenDay] = useState<CalendarDateText | null>(
    editLastDrinkOn,
  );
  const [panel, setPanel] = useState<OpenPanel | null>(
    editLastDrinkOn === null ? null : LAST_DRINK_PANEL,
  );
  const arrangement = useDayRowArrangement();

  const defaultDay = useDefaultDay();
  const latestDay = defaultDay.data?.date;
  const selectedDay =
    latestDay === undefined
      ? undefined
      : earlierOf(chosenDay ?? latestDay, latestDay);

  const day = useDay(selectedDay);
  const learningDay = useLearningDay(selectedDay);
  const gymDay = useGymDay(selectedDay);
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
    dayKpis({
      day: day.data,
      goals: goals.data,
      week: week.data,
      streak: streak.data,
      today: latestDay,
    }),
    garminKpis({
      days: garminDays.data?.days,
      selectedDay,
      today: latestDay,
    }),
  );
  const evolution = hero({
    score: score.data,
    history: scoreHistory.data,
    buildUp: freshStart.data?.scoreBuildUp,
  });
  const milestone = milestoneCard({
    plan: plan.data,
    records: records.data,
    today: latestDay,
  });
  const garminDay = garminDays.data?.days.find(
    (candidate) => candidate.date === selectedDay,
  );

  return (
    <div className={styles["page"]}>
      <header className={styles["header"]}>
        <h1 className={styles["date"]}>
          {selectedDay === undefined
            ? "Today"
            : formatDate(toLocalDate(selectedDay))}
        </h1>
        <PillGroup label="Day">
          <PillButton
            label="Previous day"
            icon={<Icon glyph={AltArrowLeftIcon} />}
            disabled={selectedDay === undefined}
            onClick={() => {
              goBy(-1);
            }}
          />
          <PillButton
            label="Go to today"
            text="Today"
            disabled={latestDay === undefined}
            onClick={() => {
              if (latestDay !== undefined) {
                goTo(latestDay);
              }
            }}
          />
          <PillButton
            label="Next day"
            icon={<Icon glyph={AltArrowRightIcon} />}
            disabled={selectedDay === undefined || onLatestDay}
            onClick={() => {
              goBy(1);
            }}
          />
        </PillGroup>
        {selectedDay !== undefined && latestDay !== undefined && (
          <DateField
            label="Jump to a day"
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
            Log day
          </Button>
        </div>
      </header>

      {loadFailed && (
        <AlertBanner
          message="Couldn't load this day"
          action={{ label: "Retry", onClick: retryLoading }}
        />
      )}

      <div
        className={styles["content"]}
        data-figures="proportional"
        data-entrance={entrance}
      >
        <div className={styles["sheet"]}>
          <section className={styles["hero"]} aria-label="Progress">
            <HeroCard {...evolution.card} surface="plain">
              <TrendChart {...evolution.chart} size="tall" />
            </HeroCard>
          </section>

          <section
            className={styles["timer"]}
            aria-label="Alcohol-free stretch"
          >
            <AlcoholFreeTimer
              stretch={stretch.data}
              now={now}
              onEditLastDrink={editLastDrink}
            />
          </section>

          <section className={styles["kpis"]} aria-label="Key figures">
            {kpis.map((kpi) => (
              <div key={kpi.label} className={styles["kpi"]}>
                <KpiCard {...kpi} surface="plain" />
              </div>
            ))}
          </section>

          <section
            className={styles["aside"]}
            aria-label="Milestone and records"
          >
            <MilestoneCard {...milestone} surface="plain" />
          </section>
        </div>

        <TodayPlans
          day={selectedDay}
          onOpenPlans={onOpenPlans}
          onStartRoutine={onStartRoutine}
        />

        <WeekRecap
          recap={weekRecap({
            week: week.data,
            plan: plan.data,
            goals: goals.data,
            runningWeeks: runningWeeks.data?.weeks,
            today: latestDay,
          })}
          onEditGoals={openGoals}
        />

        <section
          className={styles["section"]}
          aria-labelledby="day-cards-label"
          data-surface="plain"
        >
          <div className={styles["sectionHead"]}>
            <h2 id="day-cards-label" className={styles["sectionLabel"]}>
              Day
            </h2>
            {agenda !== null && (
              <p className={styles["agenda"]} title={agenda}>
                {agenda}
              </p>
            )}
          </div>
          {day.data !== undefined && (
            <ul
              className={styles["tiles"]}
              data-arrangement={arrangement}
              aria-label="Day tiles"
            >
              {arrangedTiles(
                dayTiles(
                  day.data,
                  {
                    day: garminDay,
                    runs: dayRuns.data?.activities,
                  },
                  learningDay.data?.date === selectedDay
                    ? learningDay.data
                    : undefined,
                  gymDay.data?.date === selectedDay ? gymDay.data : undefined,
                ),
                arrangement,
              ).map((tile) => (
                <DayTileItem
                  key={tile.id}
                  tile={tile}
                  onOpenSection={(section) => {
                    setPanel({ section });
                  }}
                  onOpenArea={onOpenArea}
                />
              ))}
            </ul>
          )}
        </section>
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
