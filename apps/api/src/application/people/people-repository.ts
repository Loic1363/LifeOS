import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { Person } from "../../domain/people/person.js";
import type { SocialOuting } from "../../domain/social/social-outing.js";

export interface PeopleRepository {
  list(): Promise<readonly Person[]>;
  listOutingsThrough(to: CalendarDate): Promise<readonly SocialOuting[]>;
}

export const PEOPLE_REPOSITORY = Symbol("PeopleRepository");
