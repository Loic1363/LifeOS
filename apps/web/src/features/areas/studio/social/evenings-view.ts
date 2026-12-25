import type { SocialEvenings } from "@lifeos/contracts";
import { addDays, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type {
  ComparedBar,
  EveningRange,
  KeyFigureProps,
  RoundedBar,
} from "../../../../ui";
import { signedCount } from "./outings-view";
import { SECONDS_PER_MINUTE, clockOf } from "./social-clock";

export const LATE_END_MINUTE = 25 * 60;
const SCORE_TOP = 100;
const BRIGHTEST_WEEKDAYS = 2;
const A_MONDAY = "2026-01-05";

export function homeLinesOf(
  evenings: SocialEvenings,
  { formats, messages }: Wording,
): readonly string[] {
  const words = messages.studioSocialTabs.evenings;
  if (evenings.averageMinutes === null || evenings.latestReturn === null) {
    return [words.noHome];
  }
  return [
    words.averageOut(
      formats.formatDuration(evenings.averageMinutes * SECONDS_PER_MINUTE),
    ),
    words.latest(
      clockOf(evenings.latestReturn.minute),
      formats.formatDate(toLocalDate(evenings.latestReturn.date)),
    ),
  ];
}

export function eveningRangesOf(
  evenings: SocialEvenings,
  { formats, messages }: Wording,
): readonly EveningRange[] {
  const words = messages.studioSocialTabs.evenings;
  return evenings.ranges.outings.map((outing, index) => {
    const dateText = formats.formatDate(toLocalDate(outing.date));
    return {
      key: `${outing.date}-${String(index)}`,
      dateText,
      from: outing.start,
      to: outing.end,
      late: outing.end > LATE_END_MINUTE,
      lead: `${dateText} · ${outing.description}`,
      valueText: words.range(clockOf(outing.start), clockOf(outing.end)),
    };
  });
}

export interface SleepComparison {
  readonly bars: readonly ComparedBar[];
  readonly line: string | undefined;
  readonly enough: boolean;
}

export function sleepComparisonOf(
  evenings: SocialEvenings,
  { messages }: Wording,
): SleepComparison {
  const words = messages.studioSocialTabs.evenings;
  const { afterOuting, otherNights, difference, enough } = evenings.sleepAfter;
  const barOf = (
    key: string,
    label: string,
    group: { readonly count: number; readonly average: number | null },
    mark: ComparedBar["mark"],
  ): ComparedBar => ({
    key,
    label,
    valueLabel:
      group.average === null ? "–" : String(Math.round(group.average)),
    unit: words.scoreUnit,
    note: words.nightsCount(group.count),
    share: group.average === null ? 0 : group.average / SCORE_TOP,
    mark,
  });
  const rounded = difference === null ? null : Math.round(difference);
  return {
    bars: [
      barOf("after", words.afterOuting, afterOuting, "social-four"),
      barOf("other", words.otherNights, otherNights, "social-two"),
    ],
    line:
      rounded === null
        ? undefined
        : rounded === 0
          ? words.sameSleep
          : words.sleepDifference(signedCount(rounded)),
    enough,
  };
}

export function brightestIndexes(
  counts: readonly number[],
): ReadonlySet<number> {
  const ranked = counts
    .map((count, index) => ({ count, index }))
    .filter(({ count }) => count > 0)
    .sort(
      (left, right) => right.count - left.count || left.index - right.index,
    );
  return new Set(ranked.slice(0, BRIGHTEST_WEEKDAYS).map(({ index }) => index));
}

export interface WeekdayBars {
  readonly bars: readonly RoundedBar[];
  readonly scaleTop: number;
  readonly summary: string;
}

export function weekdayBarsOf(
  evenings: SocialEvenings,
  { formats, messages }: Wording,
): WeekdayBars {
  const words = messages.studioSocialTabs.evenings;
  const { counts } = evenings.weekdays;
  const brightest = brightestIndexes(counts);
  const total = counts.reduce((sum, count) => sum + count, 0);
  return {
    bars:
      total === 0
        ? []
        : counts.map((count, index): RoundedBar => {
            const day = toLocalDate(addDays(A_MONDAY, index));
            return {
              key: String(index),
              title: formats.formatCapitalized(
                formats.formatWeekdayInFull(day),
              ),
              value: count,
              mark: brightest.has(index) ? "social-four" : "social-two",
              valueLabel: String(count),
              label: formats.formatWeekday(day),
              strong: false,
              valueText: words.weekdayValue(count),
            };
          }),
    scaleTop: Math.max(1, ...counts),
    summary: words.weekdaysSummary(total),
  };
}

export function eveningFiguresOf(
  evenings: SocialEvenings,
  { formats, messages }: Wording,
): readonly KeyFigureProps[] {
  const words = messages.studioSocialTabs.evenings;
  const { longest, drinks } = evenings;
  const leftOut = {
    label: words.longestInfo,
    text: words.longestText(longest.withoutEnd),
  };
  return [
    longest.evening === null
      ? { label: words.longest, value: "–", note: words.noLongest }
      : {
          label: words.longest,
          value: formats.formatDuration(
            longest.evening.minutes * SECONDS_PER_MINUTE,
          ),
          note: formats.formatDate(toLocalDate(longest.evening.date)),
          ...(longest.withoutEnd > 0 ? { info: leftOut } : {}),
        },
    drinks.outingDays.average === null
      ? {
          label: words.drinks,
          value: "–",
          note: words.noDrinks,
        }
      : {
          label: words.drinks,
          value: formats.formatOneDecimal(drinks.outingDays.average),
          unit: words.drinksUnit,
          note:
            drinks.otherDays.average === null
              ? undefined
              : words.drinksOther(
                  formats.formatOneDecimal(drinks.otherDays.average),
                ),
          info: {
            label: words.drinks,
            text: words.drinksInfo(
              drinks.outingDays.count,
              drinks.otherDays.count,
            ),
          },
        },
  ];
}
