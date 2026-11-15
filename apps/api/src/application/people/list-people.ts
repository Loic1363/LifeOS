import { type Person, inNameOrder } from "../../domain/people/person.js";
import type { PeopleRepository } from "./people-repository.js";

export class ListPeople {
  constructor(private readonly people: PeopleRepository) {}

  async execute(): Promise<readonly Person[]> {
    return inNameOrder(await this.people.list());
  }
}
