import type { Person } from "../../domain/people/person.js";

export interface PeopleRepository {
  list(): Promise<readonly Person[]>;
}

export const PEOPLE_REPOSITORY = Symbol("PeopleRepository");
