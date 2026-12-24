import type { Noun } from "../../language";
import { ENGLISH, type FormatContext } from "./format-context";

export interface QuantityParts {
  readonly value: string;
  readonly unit: string;
}

export const MINUS_SIGN = "−";

const MILLILITRES_PER_CENTILITRE = 10;
const MILLILITRES_PER_LITRE = 1000;
const PERCENT = 100;

function rounded(value: number, decimals: number): number {
  const scale = 10 ** decimals;
  const scaled = Math.round(Math.abs(value) * scale) / scale;
  return value < 0 ? -scaled : scaled;
}

const DAYS_SHOWN_AS_DAYS = 14;
const DAYS_SHOWN_AS_WEEKS = 59;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30.44;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const METRES_PER_KILOMETRE = 1000;
const WEIGHT_IMPACT_DECIMALS = 1;

export type WeightJourneyVerb = "lost" | "gained";

export interface ValueWithRest {
  readonly value: string;
  readonly valueRest: string;
}

function percentageOf(fraction: number): number {
  const percent = rounded(fraction * PERCENT, 1);
  return Math.abs(percent) >= PERCENT ? rounded(percent, 0) : percent;
}

export function quantityFormats({
  tools,
  words,
}: Pick<FormatContext, "tools" | "words">) {
  function withoutTrailingZeros(value: number, decimals: number): string {
    return tools.figure(rounded(value, decimals));
  }

  function countedParts(value: number, noun: Noun): QuantityParts {
    return { value: tools.figure(value), unit: tools.nounFor(value, noun) };
  }

  function joined({ value, unit }: QuantityParts): string {
    return `${value}${tools.unitSpace}${unit}`;
  }

  function signed(value: number, decimals: number): string {
    const shown = rounded(value, decimals);
    if (shown === 0) {
      return "0";
    }
    return `${shown > 0 ? "+" : MINUS_SIGN}${tools.figure(Math.abs(shown))}`;
  }

  function grouped(value: number): string {
    return tools.grouped(Math.abs(value));
  }

  function volumeParts(millilitres: number): QuantityParts {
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

  function formatVolume(millilitres: number): string {
    return joined(volumeParts(millilitres));
  }

  function drinksParts(drinks: number): QuantityParts {
    return countedParts(drinks, words.nouns.drink);
  }

  function formatDrinks(drinks: number): string {
    return joined(drinksParts(drinks));
  }

  function formatDrinksOfMax(drinks: number, max: number): string {
    return words.quantity.ofMax(tools.figure(drinks), tools.figure(max));
  }

  function formatDrinksChange(drinks: number): string {
    return `${signed(drinks, 0)} ${drinksParts(Math.abs(drinks)).unit}`;
  }

  function formatStandardUnits(units: number): string {
    const shown = rounded(units, 1);
    return `≈ ${tools.count(shown, words.nouns.standardUnit)}`;
  }

  function formatOrdinal(count: number): string {
    return words.ordinal(count);
  }

  function weightParts(kilograms: number): QuantityParts {
    return { value: withoutTrailingZeros(kilograms, 2), unit: "kg" };
  }

  function formatWeight(kilograms: number): string {
    return joined(weightParts(kilograms));
  }

  function weightJourneyParts(
    movedKilograms: number,
    totalKilograms: number,
    verb: WeightJourneyVerb,
  ): { readonly value: string; readonly valueRest: string } {
    return {
      value: words.quantity.kilogramsMoved(rounded(movedKilograms, 1), verb),
      valueRest: words.quantity.ofTotal(
        withoutTrailingZeros(totalKilograms, 1),
      ),
    };
  }

  function formatWeightToGo(kilograms: number): string {
    return words.quantity.toGo(
      joined({ value: withoutTrailingZeros(kilograms, 1), unit: "kg" }),
    );
  }

  function formatBodyWeightEquivalent(kilograms: number): string {
    return `≈ ${joined(weightParts(kilograms))}`;
  }

  function weightImpactParts(kilograms: number): QuantityParts {
    return {
      value: tools.fixed(
        Math.abs(rounded(kilograms, WEIGHT_IMPACT_DECIMALS)),
        WEIGHT_IMPACT_DECIMALS,
      ),
      unit: "kg",
    };
  }

  function formatWeightImpact(kilograms: number): string {
    return joined(weightImpactParts(kilograms));
  }

  function formatWeightImpactChange(kilograms: number): string {
    const shown = rounded(kilograms, WEIGHT_IMPACT_DECIMALS);
    const sign = shown === 0 ? "" : shown > 0 ? "+" : MINUS_SIGN;
    return `${sign}${formatWeightImpact(shown)}`;
  }

  function weightChangeParts(kilograms: number): QuantityParts {
    return { value: signed(kilograms, 2), unit: "kg" };
  }

  function formatWeightChange(kilograms: number): string {
    return joined(weightChangeParts(kilograms));
  }

  function formatWeeklyWeightChange(kilogramsPerWeek: number): string {
    return words.quantity.perWeek(
      joined({ value: signed(kilogramsPerWeek, 2), unit: "kg" }),
    );
  }

  function formatWeightPath(kilograms: readonly number[]): string {
    const steps = kilograms.map((step) => withoutTrailingZeros(step, 2));
    return joined({ value: steps.join(" → "), unit: "kg" });
  }

  function kilocaloriesParts(kilocalories: number): QuantityParts {
    return { value: grouped(rounded(kilocalories, 0)), unit: "kcal" };
  }

  function formatKilocalories(kilocalories: number): string {
    return joined(kilocaloriesParts(kilocalories));
  }

  function formatKilocaloriesChange(kilocalories: number): string {
    const shown = rounded(kilocalories, 0);
    if (shown === 0) {
      return joined({ value: "0", unit: "kcal" });
    }
    return joined({
      value: `${shown > 0 ? "+" : MINUS_SIGN}${grouped(shown)}`,
      unit: "kcal",
    });
  }

  function formatPercentage(fraction: number): string {
    const percent = percentageOf(fraction);
    const sign = percent < 0 ? MINUS_SIGN : "";
    return joined({
      value: `${sign}${tools.figure(Math.abs(percent))}`,
      unit: "%",
    });
  }

  function formatPercentageChange(fraction: number): string {
    const percent = percentageOf(fraction);
    const decimals = Math.abs(percent) >= PERCENT ? 0 : 1;
    return joined({ value: signed(percent, decimals), unit: "%" });
  }

  function formatDaysChange(days: number): string {
    return `${signed(days, 0)} ${daysParts(Math.abs(days)).unit}`;
  }

  function cupsParts(cups: number): QuantityParts {
    return countedParts(cups, words.nouns.cup);
  }

  function formatCups(cups: number): string {
    return joined(cupsParts(cups));
  }

  function daysParts(days: number): QuantityParts {
    return countedParts(days, words.nouns.day);
  }

  function formatDays(days: number): string {
    return joined(daysParts(days));
  }

  function kilometresParts(kilometres: number): QuantityParts {
    return { value: withoutTrailingZeros(kilometres, 1), unit: "km" };
  }

  function formatKilometres(kilometres: number): string {
    return joined(kilometresParts(kilometres));
  }

  function formatAbv(percent: number): string {
    return joined({ value: withoutTrailingZeros(percent, 1), unit: "%" });
  }

  function formatScore(score: number, highest: number): string {
    return `${String(score)}/${String(highest)}`;
  }

  function formatTimeRange(start: string, end: string): string {
    return `${start}–${end}`;
  }

  function formatTimeSpan(start: string, end: string): string {
    return words.span(start, end);
  }

  function formatHeartRateRange(lowest: number, highest: number): string {
    return words.span(tools.figure(lowest), formatHeartRate(highest));
  }

  function formatWeightRange(lowKg: number, highKg: number): string {
    return joined({
      value: `${withoutTrailingZeros(lowKg, 1)}–${withoutTrailingZeros(highKg, 1)}`,
      unit: "kg",
    });
  }

  function formatDateDifference(days: number): string {
    if (days === 0) {
      return words.quantity.onTheTargetDate;
    }
    const distance = Math.abs(days);
    const side = days < 0 ? words.quantity.early : words.quantity.late;
    if (distance <= DAYS_SHOWN_AS_DAYS) {
      return side(tools.count(distance, words.nouns.day));
    }
    if (distance <= DAYS_SHOWN_AS_WEEKS) {
      return side(
        tools.count(Math.round(distance / DAYS_PER_WEEK), words.nouns.week),
      );
    }
    return side(
      tools.count(Math.round(distance / DAYS_PER_MONTH), words.nouns.month),
    );
  }

  function durationParts(seconds: number): readonly QuantityParts[] {
    const minutes = Math.round(Math.max(0, seconds) / SECONDS_PER_MINUTE);
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    const rest = minutes % MINUTES_PER_HOUR;
    if (hours === 0) {
      return [{ value: String(rest), unit: "min" }];
    }
    const hourPart = { value: tools.figure(hours), unit: "h" };
    return rest === 0
      ? [hourPart]
      : [hourPart, { value: String(rest), unit: "min" }];
  }

  function formatDuration(seconds: number): string {
    return durationParts(seconds).map(joined).join(tools.unitSpace);
  }

  function formatShortDuration(seconds: number): string {
    const minutes = Math.round(Math.max(0, seconds) / SECONDS_PER_MINUTE);
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    const rest = minutes % MINUTES_PER_HOUR;
    return hours === 0
      ? joined({ value: String(rest), unit: "min" })
      : `${joined({ value: tools.figure(hours), unit: "h" })}${tools.unitSpace}${String(rest).padStart(2, "0")}`;
  }

  function formatPace(secondsPerKm: number): string {
    const total = Math.round(secondsPerKm);
    const minutes = Math.floor(total / SECONDS_PER_MINUTE);
    const rest = String(total % SECONDS_PER_MINUTE).padStart(2, "0");
    return joined({ value: `${String(minutes)}:${rest}`, unit: "/km" });
  }

  function distanceParts(metres: number): QuantityParts {
    const wholeMetres = rounded(metres, 0);
    if (Math.abs(wholeMetres) < METRES_PER_KILOMETRE) {
      return { value: tools.figure(wholeMetres), unit: "m" };
    }
    return {
      value: withoutTrailingZeros(metres / METRES_PER_KILOMETRE, 1),
      unit: "km",
    };
  }

  function formatDistance(metres: number): string {
    return joined(distanceParts(metres));
  }

  function formatWholeKilometres(metres: number): string {
    return joined({
      value: grouped(rounded(metres / METRES_PER_KILOMETRE, 0)),
      unit: "km",
    });
  }

  function stepsParts(steps: number): QuantityParts {
    const whole = rounded(steps, 0);
    return {
      value: grouped(whole),
      unit: tools.nounFor(whole, words.nouns.step),
    };
  }

  function formatSteps(steps: number): string {
    return joined(stepsParts(steps));
  }

  function heartRateParts(beatsPerMinute: number): QuantityParts {
    return {
      value: tools.figure(rounded(beatsPerMinute, 0)),
      unit: "bpm",
    };
  }

  function formatHeartRate(beatsPerMinute: number): string {
    return joined(heartRateParts(beatsPerMinute));
  }

  function formatCountChange(change: number): string {
    return signed(change, 0);
  }

  function pointsOutOfParts(points: number, maximum: number): ValueWithRest {
    return {
      value: tools.figure(points),
      valueRest: `/ ${tools.figure(maximum)}`,
    };
  }

  function formatPointsOutOf(points: number, maximum: number): string {
    const { value, valueRest } = pointsOutOfParts(points, maximum);
    return `${value} ${valueRest}`;
  }

  return {
    volumeParts,
    formatVolume,
    drinksParts,
    formatDrinks,
    formatDrinksOfMax,
    formatDrinksChange,
    formatStandardUnits,
    formatOrdinal,
    weightParts,
    formatWeight,
    weightJourneyParts,
    formatWeightToGo,
    formatBodyWeightEquivalent,
    weightImpactParts,
    formatWeightImpact,
    formatWeightImpactChange,
    weightChangeParts,
    formatWeightChange,
    formatWeeklyWeightChange,
    formatWeightPath,
    kilocaloriesParts,
    formatKilocalories,
    formatKilocaloriesChange,
    formatPercentage,
    formatPercentageChange,
    formatDaysChange,
    cupsParts,
    formatCups,
    daysParts,
    formatDays,
    kilometresParts,
    formatKilometres,
    formatAbv,
    formatScore,
    formatTimeRange,
    formatTimeSpan,
    formatHeartRateRange,
    formatWeightRange,
    formatDateDifference,
    durationParts,
    formatDuration,
    formatShortDuration,
    formatPace,
    distanceParts,
    formatDistance,
    formatWholeKilometres,
    stepsParts,
    formatSteps,
    heartRateParts,
    formatHeartRate,
    formatCountChange,
    pointsOutOfParts,
    formatPointsOutOf,
  };
}

export const {
  volumeParts,
  formatVolume,
  drinksParts,
  formatDrinks,
  formatDrinksOfMax,
  formatDrinksChange,
  formatStandardUnits,
  formatOrdinal,
  weightParts,
  formatWeight,
  weightJourneyParts,
  formatWeightToGo,
  formatBodyWeightEquivalent,
  formatWeightImpact,
  formatWeightImpactChange,
  weightChangeParts,
  formatWeightChange,
  formatWeeklyWeightChange,
  formatWeightPath,
  kilocaloriesParts,
  formatKilocalories,
  formatKilocaloriesChange,
  formatPercentage,
  formatPercentageChange,
  formatDaysChange,
  cupsParts,
  formatCups,
  daysParts,
  formatDays,
  kilometresParts,
  formatKilometres,
  formatAbv,
  formatScore,
  formatTimeRange,
  formatTimeSpan,
  formatHeartRateRange,
  formatWeightRange,
  formatDateDifference,
  durationParts,
  formatDuration,
  formatShortDuration,
  formatPace,
  distanceParts,
  formatDistance,
  formatWholeKilometres,
  stepsParts,
  formatSteps,
  heartRateParts,
  formatHeartRate,
  formatCountChange,
  pointsOutOfParts,
  formatPointsOutOf,
} = quantityFormats(ENGLISH);
