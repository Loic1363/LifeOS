import type { IncomingMessage } from "node:http";
import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  Post,
  Req,
} from "@nestjs/common";
import type {
  FreshStartResponse,
  Operation,
  ResetInput,
  UndoResetInput,
} from "@lifeos/contracts";
import { GetFreshStart } from "../../application/fresh-start/get-fresh-start.js";
import { ResetStatistics } from "../../application/fresh-start/reset-statistics.js";
import { UndoReset } from "../../application/fresh-start/undo-reset.js";
import type { ClientDevice } from "../../domain/files/client-device.js";
import {
  FILES_CONFIGURATION,
  type FilesConfiguration,
} from "../configuration/files-configuration.js";
import { deviceOf } from "../files/request-device.js";
import { toOperation } from "../updates/updates-response.js";
import {
  resetInputPipe,
  undoResetInputPipe,
} from "../validation/contract-pipes.js";
import { toFreshStartResponse } from "./fresh-start-response.js";

const NO_STORE = "no-store";

@Controller("fresh-start")
export class FreshStartController {
  private readonly logger = new Logger(FreshStartController.name);

  constructor(
    @Inject(GetFreshStart) private readonly overview: GetFreshStart,
    @Inject(ResetStatistics) private readonly resetStatistics: ResetStatistics,
    @Inject(UndoReset) private readonly undoReset: UndoReset,
    @Inject(FILES_CONFIGURATION)
    private readonly files: FilesConfiguration,
  ) {}

  private device(request: IncomingMessage): ClientDevice {
    return deviceOf(request, this.files.trustedProxies);
  }

  @Get()
  @Header("Cache-Control", NO_STORE)
  async read(): Promise<FreshStartResponse> {
    return toFreshStartResponse(await this.overview.execute());
  }

  @Post("reset")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", NO_STORE)
  async reset(
    @Req() request: IncomingMessage,
    @Body(resetInputPipe) input: ResetInput,
  ): Promise<FreshStartResponse> {
    const record = await this.resetStatistics.execute(this.device(request), {
      categories: input.categories,
      todayWeightKg: input.todayWeightKg,
      password: input.password,
    });
    this.logger.log(
      `Fresh start done: categories ${record.categories.join(", ") || "none"}, ${String(record.estimatedDays)} estimated weights, backup ${record.backup.name}`,
    );
    return toFreshStartResponse(await this.overview.execute());
  }

  @Post("undo")
  @HttpCode(HttpStatus.ACCEPTED)
  @Header("Cache-Control", NO_STORE)
  async undo(
    @Req() request: IncomingMessage,
    @Body(undoResetInputPipe) input: UndoResetInput,
  ): Promise<Operation> {
    const operation = await this.undoReset.execute(
      this.device(request),
      input.password,
    );
    this.logger.log(`Undo of the fresh start started: ${operation.id}`);
    return toOperation(operation);
  }
}
