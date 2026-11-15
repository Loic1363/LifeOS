import { Controller, Get, Inject, Query } from "@nestjs/common";
import type {
  PeopleResponse,
  PeopleSeenQuery,
  PeopleSeenResponse,
} from "@lifeos/contracts";
import { ListPeople } from "../../application/people/list-people.js";
import { ListPeopleSeen } from "../../application/people/list-people-seen.js";
import { peopleSeenQueryPipe } from "../validation/contract-pipes.js";
import { toPeopleResponse, toPeopleSeenResponse } from "./people-response.js";

@Controller("people")
export class PeopleController {
  constructor(
    @Inject(ListPeople) private readonly listPeople: ListPeople,
    @Inject(ListPeopleSeen) private readonly listPeopleSeen: ListPeopleSeen,
  ) {}

  @Get()
  async list(): Promise<PeopleResponse> {
    return toPeopleResponse(await this.listPeople.execute());
  }

  @Get("seen")
  async seen(
    @Query(peopleSeenQueryPipe) query: PeopleSeenQuery,
  ): Promise<PeopleSeenResponse> {
    return toPeopleSeenResponse(await this.listPeopleSeen.execute(query.date));
  }
}
