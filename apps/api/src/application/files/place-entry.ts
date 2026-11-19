import {
  CONFLICT_ATTEMPTS_MAX,
  numberedName,
} from "../../domain/files/conflict-name.js";
import {
  type RelativePath,
  childPath,
} from "../../domain/files/relative-path.js";
import { filesConflict } from "./files-error.js";

export async function placeWithoutReplacing(
  folder: RelativePath,
  name: string,
  isFolder: boolean,
  place: (target: RelativePath) => Promise<boolean>,
): Promise<RelativePath> {
  for (let attempt = 1; attempt <= CONFLICT_ATTEMPTS_MAX; attempt++) {
    const target = childPath(folder, numberedName(name, attempt, isFolder));
    if (await place(target)) {
      return target;
    }
  }
  throw filesConflict(`No free name was found for “${name}”`);
}
