import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import { checkedStart } from "../../domain/statistics/statistics-start.js";
import type { Clock } from "../clock.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { SettingsRepository } from "../settings/settings-repository.js";

export class ChangeStatisticsStart {
  constructor(
    private readonly settings: SettingsRepository,
    private readonly clock: Clock,
  ) {}

  async execute(date: CalendarDate | null): Promise<void> {
    const settings = await this.settings.load();
    await this.settings.save({
      ...settings,
      statisticsFrom: date === null ? null : this.checked(date),
    });
  }

  private checked(date: CalendarDate): CalendarDate {
    const checked = checkedStart(date, defaultEntryDate(this.clock.now()));
    if (!checked.ok) {
      throw new InvalidInputError(checked.issues);
    }
    return checked.value;
  }
}
