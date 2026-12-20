import type { CalendarDateText } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { addDays, toLocalDate, weekStartOf } from "../../../data";
import { studioDays } from "../../../style";
import {
  DayStrip,
  FactList,
  fillsWindowAt,
  isTightAt,
  PillSentence,
  StudioBlock,
  StudioColumns,
  StudioPanel,
  ThinColumns,
  useWording,
  type StudioSpan,
} from "../../../ui";
import { useTickingClock } from "../../today/use-ticking-clock";
import { AlcoholFreeRing } from "./AlcoholFreeRing";
import { DrinksPerWeek } from "./DrinksCharts";
import { dailyChartOf, daysOfWeek, monthFactsOf } from "./drinks-figures";
import { drinksSentence } from "./drinks-sentence";
import { datesShown, drinksStripDay } from "./strip-days";
import type { StudioDrinksData } from "./studio-drinks-data";
import { WeekDayRows } from "./WeekDayRows";

export interface DrinksOverviewProps {
  data: StudioDrinksData;
  chosen: CalendarDateText | undefined;
  span: StudioSpan;
  now: () => Date;
  onChoose: (day: CalendarDateText) => void;
}

const DAYS_AFTER_MONDAY = 6;
const DAYS_OF_A_WEEK = 7;

function ChosenDaySentence({
  data,
  chosen,
  span,
  now,
}: Omit<DrinksOverviewProps, "onChoose">): ReactElement {
  const wording = useWording();
  const instant = useTickingClock(now);
  const { today, stretch, loading } = data;
  const ready =
    today !== undefined &&
    chosen !== undefined &&
    stretch !== undefined &&
    !loading;
  return (
    <PillSentence
      sentence={
        ready
          ? drinksSentence(
              {
                today,
                chosen,
                days: data.days,
                weeks: data.weeks,
                goals: data.goals,
                stretch,
                now: instant,
                short: span === "phone",
              },
              wording,
            )
          : [wording.messages.common.loading]
      }
    />
  );
}

function ChosenWeek({
  data,
  today,
  chosen,
}: {
  data: StudioDrinksData;
  today: CalendarDateText;
  chosen: CalendarDateText;
}): ReactElement {
  const { formats, messages } = useWording();
  const words = messages.studioDrinks.week;
  const from = weekStartOf(chosen);
  const end = addDays(from, DAYS_AFTER_MONDAY);
  const to = end > today ? today : end;
  const days = daysOfWeek(data.days, from, to);
  const name = (day: CalendarDateText): string =>
    formats.formatDayMonth(toLocalDate(day));
  return (
    <StudioBlock
      title={from === weekStartOf(today) ? words.title : words.titleOfPast}
      note={words.range(name(from), name(to))}
      grow={days.length / DAYS_OF_A_WEEK}
    >
      <WeekDayRows
        days={days}
        today={today}
        mostWater={Math.max(0, ...data.days.map((day) => day.waterMl))}
      />
    </StudioBlock>
  );
}

function LastDays({
  data,
  span,
}: {
  data: StudioDrinksData;
  span: StudioSpan;
}): ReactElement {
  const wording = useWording();
  const { messages } = wording;
  const words = messages.studioDrinks;
  const water = dailyChartOf("water", data.days, data.averages.water, wording);
  const coffee = dailyChartOf(
    "coffee",
    data.days,
    data.averages.coffee,
    wording,
  );
  const emptyMessage = data.loading
    ? messages.common.loading
    : messages.studioWindow.notEnoughDays;
  return (
    <StudioBlock title={words.period.days(data.days.length)} grow={2}>
      <StudioPanel>
        <ThinColumns
          title={words.views.water}
          summary={water.summary}
          note={
            water.average === null
              ? words.period.todayOnly(water.today)
              : isTightAt(span)
                ? words.period.todayAndHighest(water.today, water.highest)
                : words.period.todayAndAverage(
                    water.today,
                    water.average.text,
                    water.average.over,
                  )
          }
          columns={water.columns}
          level="part"
          emptyMessage={emptyMessage}
        />
        <ThinColumns
          title={words.views.coffee}
          summary={coffee.summary}
          note={words.period.todayAndHighest(coffee.today, coffee.highest)}
          columns={coffee.columns}
          level="part"
          emptyMessage={emptyMessage}
        />
      </StudioPanel>
    </StudioBlock>
  );
}

export function DrinksOverview({
  data,
  chosen,
  span,
  now,
  onChoose,
}: DrinksOverviewProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioDrinks;
  const { today } = data;
  const month = monthFactsOf(data.statistics, wording);
  const onPhone = span === "phone";
  const ring = <AlcoholFreeRing stretch={data.stretch} now={now} />;
  return (
    <>
      {today !== undefined && chosen !== undefined && (
        <DayStrip
          label={words.strip.label}
          days={datesShown(today, chosen, studioDays.full).map((date) =>
            drinksStripDay(
              date,
              data.days.find((day) => day.date === date),
              wording,
            ),
          )}
          chosen={chosen}
          onChoose={onChoose}
        />
      )}
      <ChosenDaySentence data={data} chosen={chosen} span={span} now={now} />
      <StudioColumns
        fill={fillsWindowAt(span)}
        main={
          <>
            {onPhone && ring}
            <DrinksPerWeek data={data} />
            {today !== undefined && chosen !== undefined && !data.loading && (
              <ChosenWeek data={data} today={today} chosen={chosen} />
            )}
          </>
        }
        side={
          <>
            {!onPhone && ring}
            <StudioBlock
              title={words.month.soFar(
                today === undefined
                  ? ""
                  : formats.formatCapitalized(
                      formats.formatMonthInFull(toLocalDate(today)),
                    ),
              )}
              grow={1}
            >
              <FactList
                facts={[
                  month.drinks,
                  month.alcoholFree,
                  month.energy,
                  ...(isTightAt(span) ? [] : [month.units]),
                ]}
              />
            </StudioBlock>
            <LastDays data={data} span={span} />
          </>
        }
      />
    </>
  );
}
