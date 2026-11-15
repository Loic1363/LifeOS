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

interface Noun {
  readonly one: string;
  readonly several: string;
}

const HABIT_NOUNS: Readonly<Record<WeeklyHabit, Noun>> = {
  gym: { one: "session", several: "sessions" },
  englishEpisodes: { one: "episode", several: "episodes" },
  reading: { one: "page", several: "pages" },
  vocabulary: { one: "meaning", several: "meanings" },
  outings: { one: "outing", several: "outings" },
};

function counted(count: number, noun: Noun): string {
  return `${String(count)} ${count === 1 ? noun.one : noun.several}`;
}

export function formatOutingCount(outings: number): string {
  return outings === 0 ? "No outing" : counted(outings, HABIT_NOUNS.outings);
}

export function formatPeopleList(people: readonly string[]): string {
  return people.join(NAME_SEPARATOR);
}

export function formatCompany(people: readonly string[]): string | null {
  return people.length === 0 ? null : `with ${formatPeopleList(people)}`;
}

export function formatOutingTimes(
  start: string | null,
  end: string | null,
  endsNextDay: boolean,
): string | null {
  if (start === null) {
    return null;
  }
  if (end === null) {
    return `from ${start}`;
  }
  const range = formatTimeRange(start, end);
  return endsNextDay ? `${range}, ends next day` : range;
}

function present(parts: readonly (string | null)[]): readonly string[] {
  return parts.filter((part): part is string => part !== null);
}

export function formatOutingDetail(outing: OutingTexts): string | null {
  const parts = present([
    formatOutingTimes(outing.start, outing.end, outing.endsNextDay),
    formatCompany(outing.people),
  ]);
  return parts.length === 0 ? null : parts.join(SEPARATOR);
}

export function formatOutingLine(outing: OutingTexts): string {
  const times = formatOutingTimes(outing.start, outing.end, outing.endsNextDay);
  const described =
    times === null ? outing.description : `${outing.description}, ${times}`;
  return present([described, formatCompany(outing.people)]).join(SEPARATOR);
}

export function formatOutingsSummary(
  outings: number,
  people: readonly string[],
): string {
  return present([
    formatOutingCount(outings),
    people.length === 0 ? null : formatPeopleList(people),
  ]).join(SEPARATOR);
}

export function formatPersonSeen(name: string, outings: number): string {
  return `${name}${SEPARATOR}${String(outings)}`;
}

export function formatWeeklyTarget(habit: WeeklyHabit, target: number): string {
  return `${counted(target, HABIT_NOUNS[habit])} a week`;
}

export function formatWeeklyHabit(
  habit: WeeklyHabit,
  count: number,
  weeklyTarget: number,
  windowDays: number,
): string {
  return `${counted(count, HABIT_NOUNS[habit])} in ${String(windowDays)} days${SEPARATOR}${String(weeklyTarget)} a week`;
}
