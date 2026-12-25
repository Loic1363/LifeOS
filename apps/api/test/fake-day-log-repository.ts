import type { DayLogRepository } from "../src/application/day-log/day-log-repository.js";
import type { PeopleRepository } from "../src/application/people/people-repository.js";
import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
} from "../src/domain/calendar/calendar-date.js";
import {
  type DayLog,
  hasRealWeight,
  isLogged,
} from "../src/domain/day/day-log.js";
import { alcoholicDrinks } from "../src/domain/day/day-totals.js";
import { lastAlcoholicDrinkIn } from "../src/domain/day/drink-statistics.js";
import type { Person } from "../src/domain/people/person.js";
import { normalizePersonName } from "../src/domain/people/person-name.js";
import type { SocialOuting } from "../src/domain/social/social-outing.js";
import {
  type LoggedWeight,
  isEstimated,
} from "../src/domain/weight/logged-weight.js";

export class FakeDayLogRepository
  implements DayLogRepository, PeopleRepository
{
  private readonly days = new Map<string, DayLog>();
  private readonly people = new Map<string, Person>();
  private lastPersonId = 0;

  constructor(days: readonly DayLog[] = []) {
    for (const day of days) {
      this.store(day);
    }
  }

  private storedPerson(name: string): Person {
    const key = normalizePersonName(name);
    const known = this.people.get(key);
    if (known !== undefined) {
      return known;
    }
    this.lastPersonId += 1;
    const person = { id: this.lastPersonId, name };
    this.people.set(key, person);
    return person;
  }

  private namedOn(date: CalendarDate): readonly string[] {
    return (
      this.days
        .get(formatCalendarDate(date))
        ?.outings.flatMap((outing) => outing.people.map(normalizePersonName)) ??
      []
    );
  }

  private forgetPeopleNoLongerNamed(namedBefore: readonly string[]): void {
    const seen = new Set(
      [...this.days.values()].flatMap((day) =>
        day.outings.flatMap((outing) => outing.people.map(normalizePersonName)),
      ),
    );
    for (const key of namedBefore) {
      if (!seen.has(key)) {
        this.people.delete(key);
      }
    }
  }

  private store(day: DayLog): DayLog {
    const namedBefore = this.namedOn(day.date);
    const stored = {
      ...day,
      outings: day.outings.map((outing) => ({
        ...outing,
        people: outing.people.map((name) => this.storedPerson(name).name),
      })),
    };
    this.days.set(formatCalendarDate(day.date), stored);
    this.forgetPeopleNoLongerNamed(namedBefore);
    return stored;
  }

  list(): Promise<readonly Person[]> {
    return Promise.resolve([...this.people.values()]);
  }

  listOutingsThrough(to: CalendarDate): Promise<readonly SocialOuting[]> {
    return Promise.resolve(
      this.inDateOrder()
        .filter((day) => compareCalendarDates(day.date, to) <= 0)
        .flatMap((day) =>
          day.outings.map((outing, position) => ({
            date: day.date,
            position,
            description: outing.description,
            startMinute: outing.startMinute,
            endMinute: outing.endMinute,
            people: outing.people.map((name) => this.storedPerson(name)),
          })),
        ),
    );
  }

  private inDateOrder(): readonly DayLog[] {
    return [...this.days.values()].sort((left, right) =>
      compareCalendarDates(left.date, right.date),
    );
  }

  find(date: CalendarDate): Promise<DayLog | null> {
    return Promise.resolve(this.days.get(formatCalendarDate(date)) ?? null);
  }

  findRange(from: CalendarDate, to: CalendarDate): Promise<readonly DayLog[]> {
    return Promise.resolve(
      this.inDateOrder().filter(
        (day) =>
          compareCalendarDates(day.date, from) >= 0 &&
          compareCalendarDates(day.date, to) <= 0,
      ),
    );
  }

  save(day: DayLog): Promise<DayLog> {
    return Promise.resolve(this.store(day));
  }

  remove(date: CalendarDate): Promise<void> {
    const namedBefore = this.namedOn(date);
    this.days.delete(formatCalendarDate(date));
    this.forgetPeopleNoLongerNamed(namedBefore);
    return Promise.resolve();
  }

  listLoggedDates(): Promise<readonly CalendarDate[]> {
    return Promise.resolve(
      this.inDateOrder()
        .filter(isLogged)
        .map((day) => day.date),
    );
  }

  listDaysWithAlcohol(): Promise<readonly DayLog[]> {
    return Promise.resolve(
      this.inDateOrder().filter((day) => alcoholicDrinks(day.drinks) > 0),
    );
  }

  findLatestWeightBefore(date: CalendarDate): Promise<number | null> {
    return Promise.resolve(
      this.inDateOrder()
        .filter(
          (day) =>
            hasRealWeight(day) && compareCalendarDates(day.date, date) < 0,
        )
        .at(-1)?.weightKg ?? null,
    );
  }

  private weights(): readonly LoggedWeight[] {
    return this.inDateOrder().flatMap((day) =>
      day.weightKg === null
        ? []
        : [
            {
              date: day.date,
              weightKg: day.weightKg,
              ...(day.weightEstimated ? { estimated: true } : {}),
            },
          ],
    );
  }

  listWeights(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly LoggedWeight[]> {
    return Promise.resolve(
      this.weights().filter(
        (weight) =>
          compareCalendarDates(weight.date, from) >= 0 &&
          compareCalendarDates(weight.date, to) <= 0,
      ),
    );
  }

  findFirstWeight(): Promise<LoggedWeight | null> {
    return Promise.resolve(this.weights()[0] ?? null);
  }

  findLastWeight(): Promise<LoggedWeight | null> {
    return Promise.resolve(this.weights().at(-1) ?? null);
  }

  findLastRealWeight(): Promise<LoggedWeight | null> {
    return Promise.resolve(
      this.weights()
        .filter((weight) => !isEstimated(weight))
        .at(-1) ?? null,
    );
  }

  findLastAlcoholicDrinkOnOrBefore(
    date: CalendarDate,
  ): Promise<CalendarDate | null> {
    return Promise.resolve(
      lastAlcoholicDrinkIn(
        this.inDateOrder().filter(
          (day) => compareCalendarDates(day.date, date) <= 0,
        ),
      ),
    );
  }

  get size(): number {
    return this.days.size;
  }
}
