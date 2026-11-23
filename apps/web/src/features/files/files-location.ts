export type FilesView = "folder" | "trash";

export type SearchScope = "drive" | "folder";

export interface FilesLocation {
  readonly path: string;
  readonly view: FilesView;
  readonly query: string;
  readonly scope: SearchScope;
  readonly preview: string | null;
}

export interface TrailStep {
  readonly label: string;
  readonly path: string;
}

export const ROOT_LABEL = "Files";
export const TRASH_LABEL = "Trash";
const SEPARATOR = "/";

export const ROOT_LOCATION: FilesLocation = {
  path: "",
  view: "folder",
  query: "",
  scope: "drive",
  preview: null,
};

export const TRASH_LOCATION: FilesLocation = {
  ...ROOT_LOCATION,
  view: "trash",
};

export function folderLocation(path: string): FilesLocation {
  return { ...ROOT_LOCATION, path };
}

export function isSearching(location: FilesLocation): boolean {
  return location.view === "folder" && location.query !== "";
}

export function searchedFolder(location: FilesLocation): string {
  return location.scope === "drive" ? "" : location.path;
}

export function segmentsOf(path: string): readonly string[] {
  return path === "" ? [] : path.split(SEPARATOR);
}

export function joinPath(folder: string, name: string): string {
  return folder === "" ? name : `${folder}${SEPARATOR}${name}`;
}

export function parentOf(path: string): string {
  return segmentsOf(path).slice(0, -1).join(SEPARATOR);
}

export function nameOf(path: string): string {
  return segmentsOf(path).at(-1) ?? "";
}

export function isInside(path: string, folder: string): boolean {
  return path === folder || path.startsWith(`${folder}${SEPARATOR}`);
}

export function ancestorsOf(path: string): readonly string[] {
  const segments = segmentsOf(path);
  return segments.map((_, index) => segments.slice(0, index).join(SEPARATOR));
}

export function trailOf(path: string): readonly TrailStep[] {
  const segments = segmentsOf(path);
  return [
    { label: ROOT_LABEL, path: "" },
    ...segments.map((label, index) => ({
      label,
      path: segments.slice(0, index + 1).join(SEPARATOR),
    })),
  ];
}

export function placeOf(path: string): string {
  const parent = parentOf(path);
  return parent === ""
    ? ROOT_LABEL
    : `${ROOT_LABEL} ${SEPARATOR} ${segmentsOf(parent).join(` ${SEPARATOR} `)}`;
}

export function fullPlaceOf(path: string): string {
  return trailOf(path)
    .map((step) => step.label)
    .join(` ${SEPARATOR} `);
}

export function locationAbove(location: FilesLocation): FilesLocation | null {
  if (location.view === "trash") {
    return ROOT_LOCATION;
  }
  if (location.query !== "") {
    return folderLocation(location.path);
  }
  return location.path === "" ? null : folderLocation(parentOf(location.path));
}
