import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { StatisticsStart } from "../../domain/statistics/statistics-start.js";
import type { Clock } from "../clock.js";
import {
  type EntryReaders,
  type StartReaders,
  loadEntries,
  loadStart,
} from "./statistics-start-loading.js";

export class GetStatisticsStart {
  constructor(
    private readonly readers: EntryReaders & StartReaders,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<StatisticsStart> {
    const today = defaultEntryDate(this.clock.now());
    return loadStart(
      this.readers,
      await loadEntries(this.readers, today),
      today,
    );
  }
}
