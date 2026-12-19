import { ENGLISH, type FormatContext } from "./format-context";

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

type Amount = readonly [value: number, unit: string];

export function updateFormats({
  tools,
  words,
}: Pick<FormatContext, "tools" | "words">) {
  function joined(
    [larger, largerUnit]: Amount,
    [smaller, smallerUnit]: Amount,
  ): string {
    return [
      tools.figure(larger),
      largerUnit,
      String(smaller).padStart(2, "0"),
      smallerUnit,
    ].join(tools.unitSpace);
  }

  function formatElapsed(milliseconds: number): string {
    const seconds = Math.max(0, Math.floor(milliseconds / 1000));
    const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    if (hours > 0) {
      return joined([hours, "h"], [minutes % MINUTES_PER_HOUR, "min"]);
    }
    if (minutes > 0) {
      return joined([minutes, "min"], [seconds % SECONDS_PER_MINUTE, "s"]);
    }
    return `${String(seconds)}${tools.unitSpace}s`;
  }

  function formatDaysLeft(days: number): string {
    if (days < 0) {
      return words.updates.expiredDaysAgo(-days);
    }
    return days === 0
      ? words.updates.expiresToday
      : words.updates.expiresIn(days);
  }

  return {
    formatElapsed,
    formatDaysLeft,
  };
}

export const { formatElapsed, formatDaysLeft } = updateFormats(ENGLISH);
