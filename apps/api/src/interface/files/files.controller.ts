import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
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
  Put,
  Query,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import {
  FILES_UPLOAD_MEDIA_TYPE,
  type FilesContentQuery,
  type FilesEntriesResponse,
  type FilesEntry,
  type FilesFolderInput,
  type FilesListQuery,
  type FilesListResponse,
  type FilesRenameInput,
  type FilesSearchQuery,
  type FilesSearchResponse,
  type FilesSubfoldersQuery,
  type FilesSubfoldersResponse,
  type FilesTextQuery,
  type FilesTextResponse,
  type FilesThumbnailQuery,
  type FilesTransferInput,
  type FilesUploadQuery,
} from "@lifeos/contracts";
import { BrowseFiles } from "../../application/files/browse-files.js";
import { ChangeFiles } from "../../application/files/change-files.js";
import type { FileEntry } from "../../application/files/file-entry.js";
import { GetThumbnail } from "../../application/files/get-thumbnail.js";
import { invalidInput } from "../../application/invalid-input-error.js";
import {
  type ByteRange,
  parseByteRange,
  rangeLength,
} from "../../domain/files/byte-range.js";
import {
  filesContentQueryPipe,
  filesFolderInputPipe,
  filesListQueryPipe,
  filesRenameInputPipe,
  filesSearchQueryPipe,
  filesSubfoldersQueryPipe,
  filesTextQueryPipe,
  filesThumbnailQueryPipe,
  filesTransferInputPipe,
  filesUploadQueryPipe,
} from "../validation/contract-pipes.js";
import {
  CONTENT_CACHE_CONTROL,
  THUMBNAIL_CACHE_CONTROL,
  THUMBNAIL_MEDIA_TYPE,
  contentDispositionOf,
  contentSecurityPolicyOf,
  contentTypeOf,
  entityTagOf,
  honoursRange,
  isSentInline,
} from "./content-headers.js";
import {
  toFilesEntriesResponse,
  toFilesEntry,
  toFilesListResponse,
  toFilesSearchResponse,
  toFilesSubfoldersResponse,
} from "./files-response.js";
import { FilesSessionGuard } from "./files-session.guard.js";

export const UPLOAD_MEDIA_TYPE_MESSAGE = `must be sent as ${FILES_UPLOAD_MEDIA_TYPE}`;

const SHOW_HIDDEN = "true";
const DOWNLOAD = "true";
const WHOLE_FILE: ByteRange = { kind: "whole" };
const DECIMAL_NUMBER = /^\d+$/;
const WHOLE_REQUEST: readonly string[] = [];

function singleHeader(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function declaredBytesOf(request: IncomingMessage): number | null {
  const length = request.headers["content-length"] ?? "";
  return DECIMAL_NUMBER.test(length) ? Number(length) : null;
}

function mediaTypeOf(request: IncomingMessage): string {
  return (request.headers["content-type"] ?? "").split(";")[0]?.trim() ?? "";
}

function describeContent(
  response: ServerResponse,
  file: FileEntry,
  download: boolean,
): void {
  const inline = isSentInline(file, download);
  const policy = contentSecurityPolicyOf(file);
  response.setHeader("Content-Type", contentTypeOf(file, inline));
  response.setHeader(
    "Content-Disposition",
    contentDispositionOf(file.name, inline),
  );
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Accept-Ranges", "bytes");
  response.setHeader("Cache-Control", CONTENT_CACHE_CONTROL);
  response.setHeader("ETag", entityTagOf(file));
  response.setHeader("Last-Modified", file.modifiedAt.toUTCString());
  if (inline && policy !== null) {
    response.setHeader("Content-Security-Policy", policy);
  }
}

@Controller("files")
@UseGuards(FilesSessionGuard)
export class FilesController {
  private readonly logger = new Logger("Files");

  constructor(
    @Inject(BrowseFiles) private readonly browse: BrowseFiles,
    @Inject(ChangeFiles) private readonly change: ChangeFiles,
    @Inject(GetThumbnail) private readonly thumbnails: GetThumbnail,
  ) {}

  @Get("entries")
  async entries(
    @Query(filesListQueryPipe) query: FilesListQuery,
  ): Promise<FilesListResponse> {
    return toFilesListResponse(
      await this.browse.list(query.path ?? "", query.hidden === SHOW_HIDDEN),
    );
  }

  @Get("folders")
  async subfolders(
    @Query(filesSubfoldersQueryPipe) query: FilesSubfoldersQuery,
  ): Promise<FilesSubfoldersResponse> {
    return toFilesSubfoldersResponse(
      await this.browse.subfolders(
        query.path ?? "",
        query.hidden === SHOW_HIDDEN,
      ),
    );
  }

  @Get("search")
  async search(
    @Query(filesSearchQueryPipe) query: FilesSearchQuery,
  ): Promise<FilesSearchResponse> {
    return toFilesSearchResponse(
      await this.browse.search(
        query.path ?? "",
        query.q,
        query.hidden === SHOW_HIDDEN,
      ),
    );
  }

  @Get("text")
  async text(
    @Query(filesTextQueryPipe) query: FilesTextQuery,
  ): Promise<FilesTextResponse> {
    return this.browse.text(query.path);
  }

  @Get("thumbnail")
  @Header("Cache-Control", THUMBNAIL_CACHE_CONTROL)
  @Header("X-Content-Type-Options", "nosniff")
  async thumbnail(
    @Query(filesThumbnailQueryPipe) query: FilesThumbnailQuery,
  ): Promise<StreamableFile> {
    const picture = await this.thumbnails.execute(query.path);
    return new StreamableFile(picture, {
      type: THUMBNAIL_MEDIA_TYPE,
      length: picture.length,
    });
  }

  @Get("content")
  async content(
    @Query(filesContentQueryPipe) query: FilesContentQuery,
    @Req() request: IncomingMessage,
    @Res() response: ServerResponse,
  ): Promise<void> {
    const file = await this.browse.file(query.path);
    const size = file.size ?? 0;
    const range = honoursRange(singleHeader(request.headers["if-range"]), file)
      ? parseByteRange(request.headers.range, size)
      : WHOLE_FILE;
    describeContent(response, file, query.download === DOWNLOAD);
    if (range.kind === "unsatisfiable") {
      response.statusCode = HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE;
      response.setHeader("Content-Range", `bytes */${String(size)}`);
      response.end();
      return;
    }
    if (range.kind === "partial") {
      response.statusCode = HttpStatus.PARTIAL_CONTENT;
      response.setHeader(
        "Content-Range",
        `bytes ${String(range.start)}-${String(range.end)}/${String(size)}`,
      );
    }
    response.setHeader("Content-Length", String(rangeLength(range, size)));
    if (request.method === "HEAD" || size === 0) {
      response.end();
      return;
    }
    await this.send(
      this.browse.content(query.path, range.kind === "partial" ? range : null),
      response,
    );
  }

  private async send(
    content: AsyncIterable<Uint8Array>,
    response: ServerResponse,
  ): Promise<void> {
    try {
      await pipeline(Readable.from(content), response);
    } catch (error) {
      if (!response.headersSent) {
        throw error;
      }
      const reason = error instanceof Error ? error.name : typeof error;
      this.logger.warn(`A download stopped before its end (${reason})`);
      response.destroy();
    }
  }

  @Post("folders")
  async createFolder(
    @Body(filesFolderInputPipe) input: FilesFolderInput,
  ): Promise<FilesEntry> {
    return toFilesEntry(await this.change.createFolder(input.path, input.name));
  }

  @Put("content")
  @HttpCode(HttpStatus.CREATED)
  async upload(
    @Query(filesUploadQueryPipe) query: FilesUploadQuery,
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<FilesEntry> {
    try {
      if (mediaTypeOf(request) !== FILES_UPLOAD_MEDIA_TYPE) {
        throw invalidInput(WHOLE_REQUEST, UPLOAD_MEDIA_TYPE_MESSAGE);
      }
      return toFilesEntry(
        await this.change.upload({
          folder: query.path ?? "",
          name: query.name,
          declaredBytes: declaredBytesOf(request),
          source: request,
        }),
      );
    } catch (error) {
      if (!request.complete) {
        response.setHeader("Connection", "close");
        response.once("finish", () => {
          request.destroy();
        });
      }
      throw error;
    }
  }

  @Post("rename")
  @HttpCode(HttpStatus.OK)
  async rename(
    @Body(filesRenameInputPipe) input: FilesRenameInput,
  ): Promise<FilesEntry> {
    return toFilesEntry(await this.change.rename(input.path, input.name));
  }

  @Post("move")
  @HttpCode(HttpStatus.OK)
  async move(
    @Body(filesTransferInputPipe) input: FilesTransferInput,
  ): Promise<FilesEntriesResponse> {
    return toFilesEntriesResponse(
      await this.change.move(input.paths, input.destination),
    );
  }

  @Post("copy")
  @HttpCode(HttpStatus.OK)
  async copy(
    @Body(filesTransferInputPipe) input: FilesTransferInput,
  ): Promise<FilesEntriesResponse> {
    return toFilesEntriesResponse(
      await this.change.copy(input.paths, input.destination),
    );
  }
}
