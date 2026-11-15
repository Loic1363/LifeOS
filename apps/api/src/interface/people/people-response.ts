import {
  type PeopleResponse,
  type PeopleSeenResponse,
  peopleResponseSchema,
  peopleSeenResponseSchema,
} from "@lifeos/contracts";
import type { PeopleSeenView } from "../../application/people/list-people-seen.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { Person } from "../../domain/people/person.js";

export function toPeopleResponse(people: readonly Person[]): PeopleResponse {
  return peopleResponseSchema.parse({
    people: people.map(({ id, name }) => ({ id, name })),
  });
}

export function toPeopleSeenResponse({
  window,
  people,
}: PeopleSeenView): PeopleSeenResponse {
  return peopleSeenResponseSchema.parse({
    from: formatCalendarDate(window.from),
    to: formatCalendarDate(window.to),
    people: people.map(({ name, outings }) => ({ name, outings })),
  });
}
