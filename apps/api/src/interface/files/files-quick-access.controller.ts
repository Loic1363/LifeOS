import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import type {
  FilesPinInput,
  FilesPinOrderInput,
  FilesPinPath,
  FilesQuickAccessResponse,
} from "@lifeos/contracts";
import { ManageQuickAccess } from "../../application/files/manage-quick-access.js";
import {
  filesPinInputPipe,
  filesPinOrderInputPipe,
  filesPinPathPipe,
} from "../validation/contract-pipes.js";
import { toFilesQuickAccessResponse } from "./files-response.js";
import { FilesSessionGuard } from "./files-session.guard.js";

@Controller("files/quick-access")
@UseGuards(FilesSessionGuard)
export class FilesQuickAccessController {
  constructor(
    @Inject(ManageQuickAccess) private readonly quickAccess: ManageQuickAccess,
  ) {}

  @Get()
  async list(): Promise<FilesQuickAccessResponse> {
    return toFilesQuickAccessResponse(await this.quickAccess.list());
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async pin(
    @Body(filesPinInputPipe) input: FilesPinInput,
  ): Promise<FilesQuickAccessResponse> {
    return toFilesQuickAccessResponse(await this.quickAccess.pin(input.path));
  }

  @Put("order")
  async reorder(
    @Body(filesPinOrderInputPipe) input: FilesPinOrderInput,
  ): Promise<FilesQuickAccessResponse> {
    return toFilesQuickAccessResponse(
      await this.quickAccess.reorder(input.pinIds),
    );
  }

  @Delete(":id")
  async unpin(
    @Param(filesPinPathPipe) path: FilesPinPath,
  ): Promise<FilesQuickAccessResponse> {
    return toFilesQuickAccessResponse(
      await this.quickAccess.unpin(Number(path.id)),
    );
  }
}
