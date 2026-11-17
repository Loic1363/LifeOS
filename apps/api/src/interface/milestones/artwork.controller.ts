import {
  Controller,
  Get,
  Header,
  Inject,
  NotFoundException,
  Param,
  StreamableFile,
} from "@nestjs/common";
import type { ArtworkManifestResponse } from "@lifeos/contracts";
import {
  ARTWORK_STORE,
  type ArtworkStore,
} from "../../application/milestones/artwork-store.js";
import { toArtworkManifestResponse } from "./milestones-response.js";

export const ARTWORK_CACHE_CONTROL = "public, max-age=31536000, immutable";
export const ARTWORK_MANIFEST_CACHE_CONTROL = "no-store";
export const ARTWORK_CONTENT_SECURITY_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; sandbox";

function pathOf(segments: string | readonly string[]): string {
  return typeof segments === "string" ? segments : segments.join("/");
}

@Controller("artwork")
export class ArtworkController {
  constructor(@Inject(ARTWORK_STORE) private readonly artwork: ArtworkStore) {}

  @Get()
  @Header("Cache-Control", ARTWORK_MANIFEST_CACHE_CONTROL)
  async manifest(): Promise<ArtworkManifestResponse> {
    return toArtworkManifestResponse(await this.artwork.list());
  }

  @Get("files/*path")
  @Header("Cache-Control", ARTWORK_CACHE_CONTROL)
  @Header("Content-Security-Policy", ARTWORK_CONTENT_SECURITY_POLICY)
  @Header("X-Content-Type-Options", "nosniff")
  async file(
    @Param("path") segments: string | readonly string[],
  ): Promise<StreamableFile> {
    const content = await this.artwork.read(pathOf(segments));
    if (content === null) {
      throw new NotFoundException();
    }
    return new StreamableFile(content.bytes, {
      type: content.mediaType,
      length: content.bytes.length,
    });
  }
}
