export type FilesView = "folder" | "trash";

export interface FilesLocation {
  readonly path: string;
  readonly view: FilesView;
  readonly query: string;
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
  preview: null,
};

export function folderLocation(path: string): FilesLocation {
  return { ...ROOT_LOCATION, path };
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
