import type { CalendarDateText } from "@lifeos/contracts";
import {
  addDays,
  isoWeekdayOf,
  monthStartOf,
  addMonths,
  toLocalDate,
} from "../../../../data";
import type { Wording } from "../../../../style";
import {
  bandBoundsAt,
  type BandPoint,
  type KeyFigureProps,
  type TimePoint,
  type WeightChartDay,
  type WeightChartInput,
  type WeightChartMilestone,
  type WeightChartScale,
  type WeightChartTick,
} from "../../../../ui";
import {
  bodyChart,
  hasWeightPlan,
  remainingKgOf,
  targetOf,
  type BodyPeriod,
} from "../../body-view";
import {
  NO_VALUE,
  changeText,
  headlineTextOf,
  kgText,
  kgValue,
  tenthsOf,
  toneOfChange,
  wantedSignOf,
  weeksLeftText,
} from "./body-figures";
import type { BodyTabData } from "./body-tabs";
import {
  calendarDateOf,
  datesBetween,
  estimatesOf,
  latestWeighInOf,
  milestonesOf,
  trendOn,
  weighInsOf,
  type WeighIns,
} from "./body-trend";

export const CHANGE_DAYS = 30;

const SCALE_MARGIN_KG = 0.4;
const FINE_SCALE_SPAN_KG = 10;
const WIDE_SCALE_SPAN_KG = 24;
const MONTH_START = "01";
const MID_MONTH = "15";
const MONTHS_SHOWN = 12;
const MONTHS_WITHOUT_YEAR = 18;

export function trendChangeOf(
  weighIns: WeighIns,
  today: CalendarDateText,
): number | null {
  const now = trendOn(weighIns, today);
  const before = trendOn(weighIns, addDays(today, -CHANGE_DAYS));
  return now === null || before === null ? null : now - before;
}

export function weightStripOf(
  data: BodyTabData,
  wording: Wording,
): readonly KeyFigureProps[] {
  const words = wording.messages.studioBodyTabs;
  const { plan, today } = data;
  const weighIns = weighInsOf(data.weights);
  const latest = latestWeighInOf(weighIns, today);
  const change = trendChangeOf(weighIns, today);
  const wanted = wantedSignOf(plan);
  const target = targetOf(plan);
  const start = plan.journey.startWeightKg;
  const moved =
    start === null || latest === null
      ? null
      : wanted > 0
        ? latest.kg - start
        : start - latest.kg;
  const remaining = target === null ? null : remainingKgOf(plan, target);
  const info = { label: words.strip.info, text: words.strip.infoText };
  return [
    {
      label: words.strip.latest,
      value: latest === null ? NO_VALUE : kgValue(latest.kg, wording),
      unit: latest === null ? undefined : words.tabUnits.kg,
      info,
      ...(change === null
        ? { note: words.strip.noChange }
        : {
            toned: {
              lead: changeText(change, wording),
              tone: toneOfChange(change, wanted),
              rest: words.strip.in30Days,
            },
          }),
    },
    {
      label: wanted > 0 ? words.strip.gained : words.strip.lost,
      value:
        moved === null
          ? NO_VALUE
          : moved < 0
            ? wording.formats.weightChangeParts(tenthsOf(moved)).value
            : kgValue(moved, wording),
      unit: moved === null ? undefined : words.tabUnits.kg,
      note:
        start === null ? undefined : words.strip.from(kgText(start, wording)),
    },
    {
      label: words.strip.toGo,
      value: remaining === null ? NO_VALUE : kgValue(remaining, wording),
      unit: remaining === null ? undefined : words.tabUnits.kg,
      note:
        target === null
          ? words.strip.noTarget
          : words.strip.target(kgText(target, wording)),
    },
    hasWeightPlan(plan) && plan.plan !== null && plan.headline !== null
      ? {
          label: words.strip.plan,
          value: headlineTextOf(plan.headline.code, wording),
          note: weeksLeftText(today, plan.plan.targetDate, wording),
        }
      : { label: words.strip.plan, value: words.noPlan, note: words.setGoals },
  ];
}

export function periodTitleOf(
  period: BodyPeriod,
  from: CalendarDateText,
  { formats, messages }: Wording,
): string {
  const words = messages.studioBodyTabs.chart;
  switch (period) {
    case "30D":
      return words.last30;
    case "90D":
      return words.last90;
    case "1Y":
      return words.lastYear;
    case "All":
      return words.since(formats.formatMonthYear(toLocalDate(from)));
  }
}

export function chartTicksOf(
  period: BodyPeriod,
  from: CalendarDateText,
  to: CalendarDateText,
  { formats }: Wording,
): readonly WeightChartTick[] {
  if (period === "30D" || period === "90D") {
    return datesBetween(from, to)
      .filter((date) =>
        period === "30D"
          ? isoWeekdayOf(date) === 1
          : date.slice(8) === MONTH_START || date.slice(8) === MID_MONTH,
      )
      .map((date) => ({
        date: toLocalDate(date),
        label: formats.formatDayMonth(toLocalDate(date)),
      }));
  }
  const months: CalendarDateText[] = [];
  for (
    let month = addMonths(
      monthStartOf(from),
      from.slice(8) === MONTH_START ? 0 : 1,
    );
    month <= to;
    month = addMonths(month, 1)
  ) {
    months.push(month);
  }
  const step = Math.max(1, Math.ceil(months.length / MONTHS_SHOWN));
  const wide = months.length > MONTHS_WITHOUT_YEAR;
  return months
    .filter((_, index) => index % step === 0)
    .map((month) => ({
      date: toLocalDate(month),
      label: wide
        ? formats.formatMonthYear(toLocalDate(month))
        : formats.formatMonth(toLocalDate(month)),
    }));
}

function scaleStepOf(span: number): number {
  if (span <= FINE_SCALE_SPAN_KG) {
    return 1;
  }
  return span <= WIDE_SCALE_SPAN_KG ? 2 : 5;
}

export function weightScaleOf(
  values: readonly number[],
  { formats }: Wording,
): WeightChartScale {
  const finite = values.filter((value) => Number.isFinite(value));
  const lowest = finite.length === 0 ? 0 : Math.min(...finite);
  const highest = finite.length === 0 ? 1 : Math.max(...finite);
  const roughLow = Math.floor(lowest - SCALE_MARGIN_KG);
  const roughHigh = Math.ceil(highest + SCALE_MARGIN_KG);
  const step = scaleStepOf(roughHigh - roughLow);
  const low = Math.floor(roughLow / step) * step;
  const high = Math.max(low + step, Math.ceil(roughHigh / step) * step);
  const ticks: { value: number; label: string }[] = [];
  for (let value = low; value <= high; value += step) {
    ticks.push({ value, label: formats.formatFigure(value) });
  }
  return { low, high, ticks };
}

function projectionAt(
  projection: readonly TimePoint[],
  date: Date,
): number | null {
  const bounds = bandBoundsAt(
    projection.map((point) => ({
      date: point.date,
      low: point.value,
      high: point.value,
    })),
    date,
  );
  return bounds === null ? null : bounds.low;
}

function dayLinesOf(
  date: CalendarDateText,
  context: {
    readonly weighIns: WeighIns;
    readonly estimates: WeighIns;
    readonly trend: number | null;
    readonly band: readonly BandPoint[];
    readonly projection: readonly TimePoint[];
    readonly today: CalendarDateText;
  },
  wording: Wording,
): readonly string[] {
  const words = wording.messages.studioBodyTabs.chart;
  const local = toLocalDate(date);
  const bounds = bandBoundsAt(context.band, local);
  const corridor =
    bounds === null
      ? []
      : [
          words.corridor(
            wording.formats.formatWeightRange(
              tenthsOf(bounds.low),
              tenthsOf(bounds.high),
            ),
          ),
        ];
  if (date > context.today) {
    const projected = projectionAt(context.projection, local);
    return [
      ...corridor,
      ...(projected === null
        ? []
        : [words.projection(kgText(projected, wording))]),
    ];
  }
  const weighed = context.weighIns.get(date);
  const estimated = context.estimates.get(date);
  return [
    weighed !== undefined
      ? kgText(weighed, wording)
      : estimated !== undefined
        ? words.estimated(kgText(estimated, wording))
        : words.notWeighed,
    context.trend === null
      ? words.noTrend
      : words.trend(kgText(context.trend, wording)),
    ...corridor,
  ];
}

export interface WeightChartView {
  readonly input: WeightChartInput;
  readonly title: string;
  readonly summary: string;
  readonly empty: boolean;
}

export function milestonesWithin(
  data: BodyTabData,
  from: CalendarDateText,
  to: CalendarDateText,
): readonly { readonly date: CalendarDateText; readonly kg: number }[] {
  const { journey } = data.plan;
  if (journey.startDate === null || journey.startWeightKg === null) {
    return [];
  }
  return milestonesOf(
    weighInsOf(data.weights),
    journey.startDate,
    journey.startWeightKg,
    data.today,
  ).filter((milestone) => milestone.date >= from && milestone.date <= to);
}

export function milestonePlaceOf(
  weighIns: WeighIns,
  date: CalendarDateText,
  from: CalendarDateText,
): { readonly date: CalendarDateText; readonly kg: number } | null {
  const earlier = latestWeighInOf(weighIns, date);
  if (earlier !== null && earlier.date >= from) {
    return earlier;
  }
  const trend = trendOn(weighIns, date);
  return trend === null ? null : { date, kg: trend };
}

export function weightChartOf(
  data: BodyTabData,
  period: BodyPeriod,
  wording: Wording,
): WeightChartView {
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs.chart;
  const chart = bodyChart({
    weights: data.weights,
    plan: data.plan,
    today: data.today,
    period,
    freshStartDate: data.freshStartDate,
  });
  const from = calendarDateOf(chart.domain.from);
  const to = calendarDateOf(chart.domain.to);
  const weighIns = weighInsOf(data.weights);
  const estimates = estimatesOf(data.weights);
  const band = chart.band?.points ?? [];
  const projection =
    chart.series.find((line) => line.id === "projection")?.points ?? [];
  const reached = milestonesWithin(data, from, to);
  const reachedOn = (date: CalendarDateText): readonly string[] =>
    reached
      .filter((milestone) => milestone.date === date)
      .map((milestone) => words.milestone(kgText(milestone.kg, wording)));
  const days: WeightChartDay[] = datesBetween(from, to).map((date) => {
    const past = date <= data.today;
    const trend = past ? trendOn(weighIns, date) : null;
    const estimated = estimates.get(date);
    return {
      key: date,
      date: toLocalDate(date),
      weight: past ? (weighIns.get(date) ?? estimated ?? null) : null,
      trend,
      estimated: estimated ?? null,
      title: formats.formatDate(toLocalDate(date)),
      lines: [
        ...dayLinesOf(
          date,
          { weighIns, estimates, trend, band, projection, today: data.today },
          wording,
        ),
        ...reachedOn(date),
      ],
    };
  });
  const milestones: WeightChartMilestone[] = reached.flatMap((milestone) => {
    const place = milestonePlaceOf(weighIns, milestone.date, from);
    return place === null
      ? []
      : [
          {
            key: `${milestone.date}-${String(milestone.kg)}`,
            date: toLocalDate(milestone.date),
            on: toLocalDate(place.date),
            value: place.kg,
            label: formats.formatFigure(milestone.kg),
            title: formats.formatDate(toLocalDate(milestone.date)),
            text: words.milestone(kgText(milestone.kg, wording)),
          },
        ];
  });
  const target = targetOf(data.plan);
  const targetDate = data.plan.plan?.targetDate ?? null;
  const projectedDate = data.plan.trend.projectedDate;
  const shown = (date: CalendarDateText): boolean => date >= from && date <= to;
  const trendValues = days.flatMap((day) =>
    day.trend === null ? [] : [day.trend],
  );
  const weightValues = days.flatMap((day) =>
    day.weight === null ? [] : [day.weight],
  );
  const estimateValues = days.flatMap((day) =>
    day.estimated === null ? [] : [day.estimated],
  );
  const bandValues = band
    .filter((point) => shown(calendarDateOf(point.date)))
    .flatMap((point) => [point.low, point.high]);
  const projectionValues = projection
    .filter((point) => shown(calendarDateOf(point.date)))
    .map((point) => point.value);
  const start = chart.annotations[0];
  const startValues =
    start !== undefined && shown(calendarDateOf(start.date))
      ? [start.value]
      : [];
  const targetValues =
    chart.reference?.widensScale === true ? [chart.reference.value] : [];
  const arrival =
    projectedDate !== null && target !== null && projection.length > 0
      ? {
          date: toLocalDate(projectedDate),
          value: target,
          label: words.arrival(
            formats.formatMonthYear(toLocalDate(projectedDate)),
          ),
        }
      : null;
  const marker = chart.markers?.[0];
  const shownWeighIns = [...weighIns.keys()].filter(shown).length;
  return {
    title: periodTitleOf(period, from, wording),
    summary:
      trendValues.length === 0
        ? words.noLine
        : words.summary(
            shownWeighIns,
            formats.formatDate(chart.domain.from),
            formats.formatDate(chart.domain.to),
          ),
    empty: trendValues.length < 2,
    input: {
      days,
      band,
      target:
        target === null
          ? null
          : {
              value: target,
              label: words.target(
                kgText(target, wording),
                targetDate === null
                  ? null
                  : formats.formatDayMonthYear(toLocalDate(targetDate)),
              ),
            },
      start:
        start === undefined
          ? null
          : {
              date: start.date,
              value: start.value,
              label: words.start(kgText(start.value, wording)),
            },
      today: toLocalDate(data.today),
      projection,
      arrival,
      freshStart:
        marker === undefined || !shown(calendarDateOf(marker.date))
          ? null
          : { date: marker.date, label: words.freshStart },
      milestones,
      domain: chart.domain,
      scale: weightScaleOf(
        [
          ...weightValues,
          ...trendValues,
          ...estimateValues,
          ...bandValues,
          ...projectionValues,
          ...startValues,
          ...targetValues,
        ],
        wording,
      ),
      ticks: chartTicksOf(period, from, to, wording),
    },
  };
}
