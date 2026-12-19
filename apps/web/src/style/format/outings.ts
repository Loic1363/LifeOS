import type { Noun } from "../../language";
import { ENGLISH, type FormatContext } from "./format-context";
import { formatTimeRange } from "./quantities";

const SEPARATOR = " · ";
const NAME_SEPARATOR = ", ";

export interface OutingTexts {
  readonly description: string;
  readonly start: string | null;
  readonly end: string | null;
  readonly endsNextDay: boolean;
  readonly people: readonly string[];
}

export type WeeklyHabit =
  "gym" | "englishEpisodes" | "reading" | "vocabulary" | "outings";

function present(parts: readonly (string | null)[]): readonly string[] {
  return parts.filter((part): part is string => part !== null);
}

export function outingFormats({
  tools,
  words,
}: Pick<FormatContext, "tools" | "words">) {
  const habitNouns: Readonly<Record<WeeklyHabit, Noun>> = {
    gym: words.nouns.session,
    englishEpisodes: words.nouns.episode,
    reading: words.nouns.page,
    vocabulary: words.nouns.meaning,
    outings: words.nouns.outing,
  };

  function formatOutingCount(outings: number): string {
    return outings === 0
      ? words.outings.none
      : tools.count(outings, words.nouns.outing);
  }

  function formatPeopleList(people: readonly string[]): string {
    return people.join(NAME_SEPARATOR);
  }

  function formatCompany(people: readonly string[]): string | null {
    return people.length === 0
      ? null
      : words.outings.with(formatPeopleList(people));
  }

  function formatOutingTimes(
    start: string | null,
    end: string | null,
    endsNextDay: boolean,
  ): string | null {
    if (start === null) {
      return null;
    }
    if (end === null) {
      return words.outings.from(start);
    }
    const range = formatTimeRange(start, end);
    return endsNextDay ? words.outings.endsNextDay(range) : range;
  }

  function formatOutingDetail(outing: OutingTexts): string | null {
    const parts = present([
      formatOutingTimes(outing.start, outing.end, outing.endsNextDay),
      formatCompany(outing.people),
    ]);
    return parts.length === 0 ? null : parts.join(SEPARATOR);
  }

  function formatOutingLine(outing: OutingTexts): string {
    const times = formatOutingTimes(
      outing.start,
      outing.end,
      outing.endsNextDay,
    );
    const described =
      times === null ? outing.description : `${outing.description}, ${times}`;
    return present([described, formatCompany(outing.people)]).join(SEPARATOR);
  }

  function formatOutingsSummary(
    outings: number,
    people: readonly string[],
  ): string {
    return present([
      formatOutingCount(outings),
      people.length === 0 ? null : formatPeopleList(people),
    ]).join(SEPARATOR);
  }

  function formatPersonSeen(name: string, outings: number): string {
    return `${name}${SEPARATOR}${tools.figure(outings)}`;
  }

  function formatWeeklyTarget(habit: WeeklyHabit, target: number): string {
    return words.outings.weeklyTarget(tools.count(target, habitNouns[habit]));
  }

  function formatWeeklyHabit(
    habit: WeeklyHabit,
    count: number,
    weeklyTarget: number,
    windowDays: number,
  ): string {
    return [
      words.outings.inDays(tools.count(count, habitNouns[habit]), windowDays),
      words.outings.weeklyTarget(tools.figure(weeklyTarget)),
    ].join(SEPARATOR);
  }

  return {
    formatOutingCount,
    formatPeopleList,
    formatCompany,
    formatOutingTimes,
    formatOutingDetail,
    formatOutingLine,
    formatOutingsSummary,
    formatPersonSeen,
    formatWeeklyTarget,
    formatWeeklyHabit,
  };
}

export const {
  formatOutingCount,
  formatPeopleList,
  formatCompany,
  formatOutingTimes,
  formatOutingDetail,
  formatOutingLine,
  formatOutingsSummary,
  formatPersonSeen,
  formatWeeklyTarget,
  formatWeeklyHabit,
} = outingFormats(ENGLISH);
