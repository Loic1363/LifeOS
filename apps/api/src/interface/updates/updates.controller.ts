import type { IncomingMessage } from "node:http";
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
  Req,
} from "@nestjs/common";
import {
  type InstallInput,
  type NoticeSeenInput,
  type Operation,
  type OperationDetail,
  type OperationProgress,
  type PasswordOnlyInput,
  type PlanResponse,
  type RegistryTokenExpiryInput,
  type ReleasesTokenInput,
  type SkipVersionInput,
  type UpdatePreferencesInput,
  type UpdatesResponse,
  type VersionPath,
  operationIdSchema,
  operationHistorySchema,
  updatePlanSchema,
} from "@lifeos/contracts";
import { ManageUpdates } from "../../application/updates/manage-updates.js";
import type { ClientDevice } from "../../domain/files/client-device.js";
import {
  FILES_CONFIGURATION,
  type FilesConfiguration,
} from "../configuration/files-configuration.js";
import { deviceOf } from "../files/request-device.js";
import {
  installInputPipe,
  noticeSeenInputPipe,
  passwordOnlyInputPipe,
  registryTokenExpiryInputPipe,
  releasesTokenInputPipe,
  skipVersionInputPipe,
  updatePreferencesInputPipe,
  versionPathPipe,
} from "../validation/contract-pipes.js";
import {
  toOperation,
  toOperationDetail,
  toOperationProgress,
  toUpdatesResponse,
} from "./updates-response.js";

const NO_STORE = "no-store";

@Controller("updates")
export class UpdatesController {
  constructor(
    @Inject(ManageUpdates) private readonly updates: ManageUpdates,
    @Inject(FILES_CONFIGURATION)
    private readonly files: FilesConfiguration,
  ) {}

  private device(request: IncomingMessage): ClientDevice {
    return deviceOf(request, this.files.trustedProxies);
  }

  @Get()
  @Header("Cache-Control", NO_STORE)
  async overview(): Promise<UpdatesResponse> {
    return toUpdatesResponse(await this.updates.overview());
  }

  @Post("check")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", NO_STORE)
  async check(): Promise<UpdatesResponse> {
    return toUpdatesResponse(await this.updates.check());
  }

  @Get("plan/:version")
  @Header("Cache-Control", NO_STORE)
  async plan(@Param(versionPathPipe) path: VersionPath): Promise<PlanResponse> {
    return updatePlanSchema.parse(await this.updates.plan(path.version));
  }

  @Post("install")
  @HttpCode(HttpStatus.ACCEPTED)
  @Header("Cache-Control", NO_STORE)
  async install(
    @Req() request: IncomingMessage,
    @Body(installInputPipe) input: InstallInput,
  ): Promise<Operation> {
    return toOperation(
      await this.updates.install(
        this.device(request),
        input.version,
        input.password,
        input.acceptedRestore,
      ),
    );
  }

  @Get("operation")
  @Header("Cache-Control", NO_STORE)
  async operation(): Promise<OperationProgress> {
    return toOperationProgress(await this.updates.operation());
  }

  @Get("history")
  @Header("Cache-Control", NO_STORE)
  async history(): Promise<{ operations: Operation[] }> {
    return operationHistorySchema.parse({
      operations: (await this.updates.history()).map(toOperation),
    });
  }

  @Get("history/:id")
  @Header("Cache-Control", NO_STORE)
  async detail(@Param("id") id: string): Promise<OperationDetail> {
    const parsed = operationIdSchema.safeParse(id);
    const detail = parsed.success
      ? await this.updates.detail(parsed.data)
      : null;
    if (detail === null) {
      throw new NotFoundException();
    }
    return toOperationDetail(detail);
  }

  @Put("preferences")
  @Header("Cache-Control", NO_STORE)
  async preferences(
    @Req() request: IncomingMessage,
    @Body(updatePreferencesInputPipe) input: UpdatePreferencesInput,
  ): Promise<UpdatesResponse> {
    return toUpdatesResponse(
      await this.updates.setAutomatic(
        this.device(request),
        input.automatic,
        input.password,
      ),
    );
  }

  @Put("releases-token")
  @Header("Cache-Control", NO_STORE)
  async setReleasesToken(
    @Req() request: IncomingMessage,
    @Body(releasesTokenInputPipe) input: ReleasesTokenInput,
  ): Promise<UpdatesResponse> {
    return toUpdatesResponse(
      await this.updates.setReleasesToken(
        this.device(request),
        input.token,
        input.password,
      ),
    );
  }

  @Delete("releases-token")
  @Header("Cache-Control", NO_STORE)
  async removeReleasesToken(
    @Req() request: IncomingMessage,
    @Body(passwordOnlyInputPipe) input: PasswordOnlyInput,
  ): Promise<UpdatesResponse> {
    return toUpdatesResponse(
      await this.updates.removeReleasesToken(
        this.device(request),
        input.password,
      ),
    );
  }

  @Put("registry-token-expiry")
  @Header("Cache-Control", NO_STORE)
  async registryTokenExpiry(
    @Req() request: IncomingMessage,
    @Body(registryTokenExpiryInputPipe) input: RegistryTokenExpiryInput,
  ): Promise<UpdatesResponse> {
    return toUpdatesResponse(
      await this.updates.setRegistryTokenExpiry(
        this.device(request),
        input.expiresOn,
        input.password,
      ),
    );
  }

  @Post("remind-later")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", NO_STORE)
  async remindLater(): Promise<UpdatesResponse> {
    return toUpdatesResponse(await this.updates.remindLater());
  }

  @Post("skip")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", NO_STORE)
  async skip(
    @Body(skipVersionInputPipe) input: SkipVersionInput,
  ): Promise<UpdatesResponse> {
    return toUpdatesResponse(await this.updates.skip(input.version));
  }

  @Post("notice-seen")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", NO_STORE)
  async noticeSeen(
    @Body(noticeSeenInputPipe) input: NoticeSeenInput,
  ): Promise<UpdatesResponse> {
    return toUpdatesResponse(await this.updates.noticeSeen(input.operationId));
  }
}
