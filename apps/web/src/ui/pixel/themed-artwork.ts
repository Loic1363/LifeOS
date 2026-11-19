import {
  ARTWORK_EXTENSIONS,
  ARTWORK_FOLDERS,
  type PixelArtwork,
} from "./artwork";

const SHARED_FOLDERS: readonly string[] = Object.values(ARTWORK_FOLDERS).map(
  (folder) => `${folder}/`,
);

function isSharedPath(path: string): boolean {
  return SHARED_FOLDERS.some((folder) => path.startsWith(folder));
}

function withoutExtension(path: string): string {
  const dot = path.lastIndexOf(".");
  return dot === -1 ? path : path.slice(0, dot);
}

export function themedArtwork(
  files: PixelArtwork,
  themeId: string,
): PixelArtwork {
  const themeFolder = `${themeId}/`;
  const shared = new Map<string, string>();
  const themed = new Map<string, string>();
  for (const [path, url] of files) {
    if (path.startsWith(themeFolder)) {
      themed.set(path.slice(themeFolder.length), url);
    } else if (isSharedPath(path)) {
      shared.set(path, url);
    }
  }
  if (themed.size === 0 && shared.size === files.size) {
    return files;
  }
  for (const path of themed.keys()) {
    for (const extension of ARTWORK_EXTENSIONS) {
      shared.delete(`${withoutExtension(path)}.${extension}`);
    }
  }
  return new Map([...shared, ...themed]);
}
