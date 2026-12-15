export interface QuantityParts {
  readonly value: string;
  readonly unit: string;
}

export const MINUS_SIGN = "−";

const MILLILITRES_PER_CENTILITRE = 10;
const MILLILITRES_PER_LITRE = 1000;
const PERCENT = 100;
const THOUSANDS_GROUP = /\B(?=(\d{3})+(?!\d))/g;

function rounded(value: number, decimals: number): number {
  const scale = 10 ** decimals;
  const scaled = Math.round(Math.abs(value) * scale) / scale;
  return value < 0 ? -scaled : scaled;
}

function withoutTrailingZeros(value: number, decimals: number): string {
  return String(rounded(value, decimals));
}

function joined({ value, unit }: QuantityParts): string {
  return `${value} ${unit}`;
}

function signed(value: number, decimals: number): string {
  const shown = rounded(value, decimals);
  if (shown === 0) {
    return "0";
  }
  return `${shown > 0 ? "+" : MINUS_SIGN}${String(Math.abs(shown))}`;
}

function grouped(value: number): string {
  return String(Math.abs(value)).replace(THOUSANDS_GROUP, ",");
}

function percentageOf(fraction: number): number {
  const percent = rounded(fraction * PERCENT, 1);
  return Math.abs(percent) >= PERCENT ? rounded(percent, 0) : percent;
}

export function volumeParts(millilitres: number): QuantityParts {
  return millilitres < MILLILITRES_PER_LITRE
    ? {
        value: withoutTrailingZeros(
          millilitres / MILLILITRES_PER_CENTILITRE,
          1,
        ),
        unit: "cl",
      }
    : {
        value: withoutTrailingZeros(millilitres / MILLILITRES_PER_LITRE, 2),
        unit: "L",
      };
}

export function formatVolume(millilitres: number): string {
  return joined(volumeParts(millilitres));
}

export function drinksParts(drinks: number): QuantityParts {
  return { value: String(drinks), unit: drinks === 1 ? "drink" : "drinks" };
}

export function formatDrinks(drinks: number): string {
  return joined(drinksParts(drinks));
}

export function formatDrinksOfMax(drinks: number, max: number): string {
  return `${String(drinks)} of ${String(max)} max`;
}

export function formatDrinksChange(drinks: number): string {
  return `${signed(drinks, 0)} ${drinksParts(Math.abs(drinks)).unit}`;
}

export function formatStandardUnits(units: number): string {
  const shown = rounded(units, 1);
  return `≈ ${String(shown)} standard ${shown === 1 ? "unit" : "units"}`;
}

const ORDINAL_SUFFIXES: Readonly<Record<number, string>> = {
  1: "st",
  2: "nd",
  3: "rd",
};
const TEENS_FROM = 11;
const TEENS_TO = 13;

export function formatOrdinal(count: number): string {
  const lastTwo = count % 100;
  const suffix =
    lastTwo >= TEENS_FROM && lastTwo <= TEENS_TO
      ? "th"
      : (ORDINAL_SUFFIXES[count % 10] ?? "th");
  return `${String(count)}${suffix}`;
}

export function weightParts(kilograms: number): QuantityParts {
  return { value: withoutTrailingZeros(kilograms, 2), unit: "kg" };
}

export function formatWeight(kilograms: number): string {
  return joined(weightParts(kilograms));
}

export type WeightJourneyVerb = "lost" | "gained";

export function weightJourneyParts(
  movedKilograms: number,
  totalKilograms: number,
  verb: WeightJourneyVerb,
): { readonly value: string; readonly valueRest: string } {
  return {
    value: `${withoutTrailingZeros(movedKilograms, 1)} kg ${verb}`,
    valueRest: `of ${withoutTrailingZeros(totalKilograms, 1)}`,
  };
}

export function formatWeightToGo(kilograms: number): string {
  return `${withoutTrailingZeros(kilograms, 1)} kg to go`;
}

export function formatBodyWeightEquivalent(kilograms: number): string {
  return `≈ ${joined(weightParts(kilograms))}`;
}

const WEIGHT_IMPACT_DECIMALS = 1;

export function formatWeightImpact(kilograms: number): string {
  return `${Math.abs(rounded(kilograms, WEIGHT_IMPACT_DECIMALS)).toFixed(WEIGHT_IMPACT_DECIMALS)} kg`;
}

export function formatWeightImpactChange(kilograms: number): string {
  const shown = rounded(kilograms, WEIGHT_IMPACT_DECIMALS);
  const sign = shown === 0 ? "" : shown > 0 ? "+" : MINUS_SIGN;
  return `${sign}${formatWeightImpact(shown)}`;
}

export function weightChangeParts(kilograms: number): QuantityParts {
  return { value: signed(kilograms, 2), unit: "kg" };
}

export function formatWeightChange(kilograms: number): string {
  return joined(weightChangeParts(kilograms));
}

export function formatWeeklyWeightChange(kilogramsPerWeek: number): string {
  return `${signed(kilogramsPerWeek, 2)} kg/week`;
}

export function formatWeightPath(kilograms: readonly number[]): string {
  const steps = kilograms.map((step) => withoutTrailingZeros(step, 2));
  return `${steps.join(" → ")} kg`;
}

export function kilocaloriesParts(kilocalories: number): QuantityParts {
  return { value: grouped(rounded(kilocalories, 0)), unit: "kcal" };
}

export function formatKilocalories(kilocalories: number): string {
  return joined(kilocaloriesParts(kilocalories));
}

export function formatKilocaloriesChange(kilocalories: number): string {
  const shown = rounded(kilocalories, 0);
  if (shown === 0) {
    return "0 kcal";
  }
  return `${shown > 0 ? "+" : MINUS_SIGN}${grouped(shown)} kcal`;
}

export function formatPercentage(fraction: number): string {
  const percent = percentageOf(fraction);
  const sign = percent < 0 ? MINUS_SIGN : "";
  return `${sign}${String(Math.abs(percent))} %`;
}

export function formatPercentageChange(fraction: number): string {
  const percent = percentageOf(fraction);
  const decimals = Math.abs(percent) >= PERCENT ? 0 : 1;
  return `${signed(percent, decimals)} %`;
}

export function formatDaysChange(days: number): string {
  return `${signed(days, 0)} ${daysParts(Math.abs(days)).unit}`;
}

export function cupsParts(cups: number): QuantityParts {
  return { value: String(cups), unit: cups === 1 ? "cup" : "cups" };
}

export function formatCups(cups: number): string {
  return joined(cupsParts(cups));
}

export function daysParts(days: number): QuantityParts {
  return { value: String(days), unit: days === 1 ? "day" : "days" };
}

export function formatDays(days: number): string {
  return joined(daysParts(days));
}

export function kilometresParts(kilometres: number): QuantityParts {
  return { value: withoutTrailingZeros(kilometres, 1), unit: "km" };
}

export function formatKilometres(kilometres: number): string {
  return joined(kilometresParts(kilometres));
}

export function formatAbv(percent: number): string {
  return `${withoutTrailingZeros(percent, 1)} %`;
}

export function formatScore(score: number, highest: number): string {
  return `${String(score)}/${String(highest)}`;
}

export function formatTimeRange(start: string, end: string): string {
  return `${start}–${end}`;
}

export function formatTimeSpan(start: string, end: string): string {
  return `${start} to ${end}`;
}

export function formatHeartRateRange(lowest: number, highest: number): string {
  return `${String(lowest)} to ${formatHeartRate(highest)}`;
}

export function formatWeightRange(lowKg: number, highKg: number): string {
  return `${withoutTrailingZeros(lowKg, 1)}–${withoutTrailingZeros(highKg, 1)} kg`;
}

const DAYS_SHOWN_AS_DAYS = 14;
const DAYS_SHOWN_AS_WEEKS = 59;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30.44;

function countOf(count: number, singular: string): string {
  return `${String(count)} ${count === 1 ? singular : `${singular}s`}`;
}

export function formatDateDifference(days: number): string {
  if (days === 0) {
    return "on the target date";
  }
  const distance = Math.abs(days);
  const side = days < 0 ? "early" : "late";
  if (distance <= DAYS_SHOWN_AS_DAYS) {
    return `${countOf(distance, "day")} ${side}`;
  }
  if (distance <= DAYS_SHOWN_AS_WEEKS) {
    return `${countOf(Math.round(distance / DAYS_PER_WEEK), "week")} ${side}`;
  }
  return `${countOf(Math.round(distance / DAYS_PER_MONTH), "month")} ${side}`;
}

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const METRES_PER_KILOMETRE = 1000;

export function durationParts(seconds: number): readonly QuantityParts[] {
  const minutes = Math.round(Math.max(0, seconds) / SECONDS_PER_MINUTE);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) {
    return [{ value: String(rest), unit: "min" }];
  }
  const hourPart = { value: String(hours), unit: "h" };
  return rest === 0
    ? [hourPart]
    : [hourPart, { value: String(rest), unit: "min" }];
}

export function formatDuration(seconds: number): string {
  return durationParts(seconds).map(joined).join(" ");
}

export function formatPace(secondsPerKm: number): string {
  const total = Math.round(secondsPerKm);
  const minutes = Math.floor(total / SECONDS_PER_MINUTE);
  const rest = String(total % SECONDS_PER_MINUTE).padStart(2, "0");
  return `${String(minutes)}:${rest} /km`;
}

export function distanceParts(metres: number): QuantityParts {
  const wholeMetres = rounded(metres, 0);
  if (Math.abs(wholeMetres) < METRES_PER_KILOMETRE) {
    return { value: String(wholeMetres), unit: "m" };
  }
  return {
    value: withoutTrailingZeros(metres / METRES_PER_KILOMETRE, 1),
    unit: "km",
  };
}

export function formatDistance(metres: number): string {
  return joined(distanceParts(metres));
}

export function formatWholeKilometres(metres: number): string {
  return `${grouped(rounded(metres / METRES_PER_KILOMETRE, 0))} km`;
}

export function stepsParts(steps: number): QuantityParts {
  const whole = rounded(steps, 0);
  return { value: grouped(whole), unit: whole === 1 ? "step" : "steps" };
}

export function formatSteps(steps: number): string {
  return joined(stepsParts(steps));
}

export function heartRateParts(beatsPerMinute: number): QuantityParts {
  return { value: String(rounded(beatsPerMinute, 0)), unit: "bpm" };
}

export function formatHeartRate(beatsPerMinute: number): string {
  return joined(heartRateParts(beatsPerMinute));
}

export function formatCountChange(change: number): string {
  return signed(change, 0);
}

export interface ValueWithRest {
  readonly value: string;
  readonly valueRest: string;
}

export function pointsOutOfParts(
  points: number,
  maximum: number,
): ValueWithRest {
  return { value: String(points), valueRest: `/ ${String(maximum)}` };
}

export function formatPointsOutOf(points: number, maximum: number): string {
  const { value, valueRest } = pointsOutOfParts(points, maximum);
  return `${value} ${valueRest}`;
}
