import { Controller, Get, Header, Inject } from "@nestjs/common";
import type { SystemStatusResponse } from "@lifeos/contracts";
import { GetSystemStatus } from "../../application/updates/get-system-status.js";
import { toSystemStatusResponse } from "./updates-response.js";

@Controller("system-status")
export class SystemStatusController {
  constructor(
    @Inject(GetSystemStatus) private readonly getStatus: GetSystemStatus,
  ) {}

  @Get()
  @Header("Cache-Control", "no-store")
  async status(): Promise<SystemStatusResponse> {
    return toSystemStatusResponse(await this.getStatus.execute());
  }
}
