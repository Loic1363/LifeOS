import type { IncomingMessage, ServerResponse } from "node:http";
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  Post,
  Put,
  Req,
  Res,
} from "@nestjs/common";
import type {
  FilesLockStatus,
  FilesPasswordInput,
  FilesUnlockInput,
} from "@lifeos/contracts";
import { isFilesError } from "../../application/files/files-error.js";
import { FilesLock } from "../../application/files/files-lock.js";
import type { ClientDevice } from "../../domain/files/client-device.js";
import {
  FILES_CONFIGURATION,
  type FilesConfiguration,
} from "../configuration/files-configuration.js";
import {
  filesPasswordInputPipe,
  filesUnlockInputPipe,
} from "../validation/contract-pipes.js";
import { toFilesLockStatus } from "./files-response.js";
import { deviceOf, tokenOf } from "./request-device.js";
import { endedSessionCookie, sessionCookie } from "./session-cookie.js";

export const LOCK_CACHE_CONTROL = "no-store";

const logger = new Logger("Files");

@Controller("files-lock")
export class FilesLockController {
  constructor(
    @Inject(FilesLock) private readonly lock: FilesLock,
    @Inject(FILES_CONFIGURATION)
    private readonly configuration: FilesConfiguration,
  ) {}

  private device(request: IncomingMessage): ClientDevice {
    return deviceOf(request, this.configuration.trustedProxies);
  }

  @Get()
  @Header("Cache-Control", LOCK_CACHE_CONTROL)
  async status(@Req() request: IncomingMessage): Promise<FilesLockStatus> {
    return toFilesLockStatus(
      await this.lock.status(this.device(request), tokenOf(request)),
    );
  }

  @Put("password")
  @Header("Cache-Control", LOCK_CACHE_CONTROL)
  async changePassword(
    @Req() request: IncomingMessage,
    @Body(filesPasswordInputPipe) input: FilesPasswordInput,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<FilesLockStatus> {
    const status = await this.lock.changePassword(
      this.device(request),
      input.currentPassword,
      input.newPassword,
    );
    response.setHeader("Set-Cookie", endedSessionCookie());
    return toFilesLockStatus(status);
  }

  @Post("session")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", LOCK_CACHE_CONTROL)
  async unlock(
    @Req() request: IncomingMessage,
    @Body(filesUnlockInputPipe) input: FilesUnlockInput,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<FilesLockStatus> {
    const device = this.device(request);
    const opened = await this.lock
      .unlock(device, input.password)
      .catch((error: unknown) => {
        if (isFilesError(error)) {
          logger.warn(
            `Files refused a password from ${device.address}: ${error.refusal}`,
          );
        }
        throw error;
      });
    logger.log(`Files unlocked from ${device.address}`);
    response.setHeader("Set-Cookie", sessionCookie(opened.token));
    return toFilesLockStatus(opened.status);
  }

  @Delete("session")
  @HttpCode(HttpStatus.NO_CONTENT)
  async lockNow(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<void> {
    await this.lock.lock(tokenOf(request));
    response.setHeader("Set-Cookie", endedSessionCookie());
  }
}
