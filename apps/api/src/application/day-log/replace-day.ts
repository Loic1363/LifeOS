import {
  type DayLog,
  createDayLog,
  holdsAnything,
} from "../../domain/day/day-log.js";
import type { DrinkServingDraft } from "../../domain/day/drink-serving.js";
import type { DrinkTimes } from "../../domain/day/drink-times.js";
import type { OutingDraft } from "../../domain/day/outing.js";
import type { Clock } from "../clock.js";
import { InvalidInputError } from "../invalid-input-error.js";
import { requirePastOrPresentDate } from "./day-date.js";
import type { DayLogRepository } from "./day-log-repository.js";
import { type DayView, toDayView } from "./day-view.js";

export interface ReplaceDayInput {
  readonly date: string;
  readonly weightKg: number | null;
  readonly weightEstimated?: boolean;
  readonly drinks: readonly DrinkServingDraft[];
  readonly drinkTimes: DrinkTimes;
  readonly outings: readonly OutingDraft[];
  readonly mood: number | null;
  readonly energy: number | null;
  readonly memo: string | null;
}

function keepsItsEstimate(
  input: ReplaceDayInput,
  stored: DayLog | null,
): boolean {
  return (
    input.weightEstimated === true &&
    stored !== null &&
    stored.weightEstimated &&
    stored.weightKg === input.weightKg
  );
}

export class ReplaceDay {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: ReplaceDayInput): Promise<DayView> {
    const date = requirePastOrPresentDate(input.date, this.clock);
    const stored =
      input.weightEstimated === true ? await this.dayLogs.find(date) : null;
    const dayLog = createDayLog(
      {
        date,
        weightKg: input.weightKg,
        weightEstimated: keepsItsEstimate(input, stored),
        drinks: input.drinks,
        drinkTimes: input.drinkTimes,
        outings: input.outings,
        mood: input.mood,
        energy: input.energy,
        memo: input.memo,
      },
      this.clock.now(),
    );
    if (!dayLog.ok) {
      throw new InvalidInputError(dayLog.issues);
    }
    if (holdsAnything(dayLog.value)) {
      return toDayView(await this.dayLogs.save(dayLog.value));
    }
    await this.dayLogs.remove(date);
    return toDayView(dayLog.value);
  }
}
