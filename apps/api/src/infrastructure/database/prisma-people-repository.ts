import type { PeopleRepository } from "../../application/people/people-repository.js";
import type { Person } from "../../domain/people/person.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export class PrismaPeopleRepository implements PeopleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly Person[]> {
    return this.prisma.person.findMany({
      select: { id: true, name: true },
      orderBy: { id: "asc" },
    });
  }
}
