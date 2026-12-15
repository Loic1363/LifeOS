import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface MapFolder {
  readonly path: string;
  readonly file: string;
  write(bytes: Uint8Array): Promise<void>;
  remove(): Promise<void>;
}

export async function createMapFolder(): Promise<MapFolder> {
  const path = await mkdtemp(join(tmpdir(), "lifeos-test-map-"));
  const file = join(path, "region.pmtiles");
  return {
    path,
    file,
    write: (bytes) => writeFile(file, bytes),
    remove: () => rm(path, { recursive: true, force: true }),
  };
}
