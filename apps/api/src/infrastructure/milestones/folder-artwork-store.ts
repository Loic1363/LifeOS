import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import type {
  ArtworkContent,
  ArtworkEntry,
  ArtworkStore,
} from "../../application/milestones/artwork-store.js";
import { isThemeId } from "../../domain/settings/settings.js";

export const ARTWORK_FOLDERS = [
  "scenes",
  "character",
  "badges/frames",
  "badges/pictograms",
  "chest",
] as const;

export const ARTWORK_MEDIA_TYPES: Readonly<Record<string, string>> = {
  png: "image/png",
  svg: "image/svg+xml",
};

export const SHARED_ARTWORK_ROOT_FOLDERS: readonly string[] = [
  "scenes",
  "character",
  "badges",
  "chest",
];

const ARTWORK_FILE_NAME = /^[a-z0-9]+(-[a-z0-9]+)*\.(png|svg)$/;

function extensionOf(name: string): string {
  return name.slice(name.lastIndexOf(".") + 1);
}

async function fileNamesIn(folder: string): Promise<readonly string[]> {
  try {
    const entries = await readdir(folder, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && ARTWORK_FILE_NAME.test(entry.name))
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

async function themeFolderNamesIn(root: string): Promise<readonly string[]> {
  try {
    const entries = await readdir(root, { withFileTypes: true });
    return entries
      .filter(
        (entry) =>
          entry.isDirectory() &&
          isThemeId(entry.name) &&
          !SHARED_ARTWORK_ROOT_FOLDERS.includes(entry.name),
      )
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

export class FolderArtworkStore implements ArtworkStore {
  constructor(private readonly root: string) {}

  async list(): Promise<readonly ArtworkEntry[]> {
    const themes = await themeFolderNamesIn(this.root);
    const folders = [
      ...ARTWORK_FOLDERS,
      ...themes.flatMap((theme) =>
        ARTWORK_FOLDERS.map((folder) => `${theme}/${folder}`),
      ),
    ];
    const perFolder = await Promise.all(
      folders.map((folder) => this.entriesIn(folder)),
    );
    return perFolder.flat();
  }

  private async entriesIn(folder: string): Promise<readonly ArtworkEntry[]> {
    const names = await fileNamesIn(join(this.root, folder));
    return Promise.all(
      names.map(async (name) => {
        const { mtimeMs, size } = await stat(join(this.root, folder, name));
        return {
          path: `${folder}/${name}`,
          version: `${String(Math.round(mtimeMs))}-${String(size)}`,
        };
      }),
    );
  }

  async read(path: string): Promise<ArtworkContent | null> {
    const listed = (await this.list()).some((entry) => entry.path === path);
    const mediaType = ARTWORK_MEDIA_TYPES[extensionOf(path)];
    if (!listed || mediaType === undefined) {
      return null;
    }
    return { mediaType, bytes: await readFile(join(this.root, path)) };
  }
}
