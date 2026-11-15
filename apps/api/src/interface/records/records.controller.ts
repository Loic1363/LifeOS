import { Controller, Get, Inject } from "@nestjs/common";
import type { RecordsResponse } from "@lifeos/contracts";
import { GetRecords } from "../../application/records/get-records.js";
import { toRecordsResponse } from "./records-response.js";

@Controller("records")
export class RecordsController {
  constructor(@Inject(GetRecords) private readonly getRecords: GetRecords) {}

  @Get()
  async get(): Promise<RecordsResponse> {
    return toRecordsResponse(await this.getRecords.execute());
  }
}
