import type { RelativePath } from "../../domain/files/relative-path.js";

export interface EntryMoveObserver {
  entryMoved(from: RelativePath, to: RelativePath): Promise<void>;
}
