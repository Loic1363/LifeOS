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
  UseGuards,
} from "@nestjs/common";
import type {
  FilesEntriesResponse,
  FilesRestoreInput,
  FilesTrashInput,
  FilesTrashItemPath,
  FilesTrashResponse,
  FilesTrashedResponse,
} from "@lifeos/contracts";
import { ManageTrash } from "../../application/files/manage-trash.js";
import {
  filesRestoreInputPipe,
  filesTrashInputPipe,
  filesTrashItemPathPipe,
} from "../validation/contract-pipes.js";
import {
  toFilesEntriesResponse,
  toFilesTrashResponse,
} from "./files-response.js";
import { FilesSessionGuard } from "./files-session.guard.js";

@Controller("files/trash")
@UseGuards(FilesSessionGuard)
export class FilesTrashController {
  constructor(@Inject(ManageTrash) private readonly trash: ManageTrash) {}

  @Get()
  async list(): Promise<FilesTrashResponse> {
    return toFilesTrashResponse(await this.trash.list());
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async moveToTrash(
    @Body(filesTrashInputPipe) input: FilesTrashInput,
  ): Promise<FilesTrashedResponse> {
    return { count: await this.trash.trash(input.paths) };
  }

  @Post("restore")
  @HttpCode(HttpStatus.OK)
  async restore(
    @Body(filesRestoreInputPipe) input: FilesRestoreInput,
  ): Promise<FilesEntriesResponse> {
    return toFilesEntriesResponse(await this.trash.restore(input.ids));
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePermanently(
    @Param(filesTrashItemPathPipe) path: FilesTrashItemPath,
  ): Promise<void> {
    await this.trash.deletePermanently(path.id);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async empty(): Promise<void> {
    await this.trash.empty();
  }
}
