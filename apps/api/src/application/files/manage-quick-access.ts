import {
  PIN_ORDER_MESSAGE,
  type Pin,
  QUICK_ACCESS_FULL_MESSAGE,
  isCompleteOrder,
  isQuickAccessFull,
  pinnedAt,
  pinsAfterMove,
} from "../../domain/files/quick-access.js";
import {
  type RelativePath,
  formatRelativePath,
  isRootPath,
  nameOf,
  parseRelativePath,
} from "../../domain/files/relative-path.js";
import { invalidInput } from "../invalid-input-error.js";
import { requireFolder } from "./browse-files.js";
import { ROOT_MESSAGE } from "./change-files.js";
import type { EntryMoveObserver } from "./entry-moves.js";
import { requirePath } from "./file-entry.js";
import type { FileStore } from "./file-store.js";
import { fileNotFound, filesConflict } from "./files-error.js";
import type {
  QuickAccessRepository,
  StoredPin,
} from "./quick-access-repository.js";

const PATH_FIELD = ["path"];
const ORDER_FIELD = ["pinIds"];

export interface PinnedFolder {
  readonly id: number;
  readonly name: string;
  readonly path: string;
}

function toPin(stored: StoredPin): readonly Pin[] {
  const parsed = parseRelativePath(stored.path);
  return parsed.ok && !isRootPath(parsed.value)
    ? [{ id: stored.id, path: parsed.value }]
    : [];
}

function toStoredPin(pin: Pin): StoredPin {
  return { id: pin.id, path: formatRelativePath(pin.path) };
}

function toPinnedFolder(pin: Pin): PinnedFolder {
  return { ...toStoredPin(pin), name: nameOf(pin.path) };
}

export class ManageQuickAccess implements EntryMoveObserver {
  constructor(
    private readonly store: FileStore,
    private readonly repository: QuickAccessRepository,
  ) {}

  private async pins(): Promise<readonly Pin[]> {
    return (await this.repository.list()).flatMap(toPin);
  }

  async list(): Promise<readonly PinnedFolder[]> {
    return (await this.pins()).map(toPinnedFolder);
  }

  async pin(pathText: string): Promise<readonly PinnedFolder[]> {
    const path = requirePath(pathText, PATH_FIELD);
    if (isRootPath(path)) {
      throw invalidInput(PATH_FIELD, ROOT_MESSAGE);
    }
    await requireFolder(this.store, path);
    const pins = await this.pins();
    if (pinnedAt(pins, path, await this.store.nameCase()) === null) {
      if (isQuickAccessFull(pins)) {
        throw filesConflict(QUICK_ACCESS_FULL_MESSAGE);
      }
      await this.repository.add(formatRelativePath(path));
    }
    return this.list();
  }

  async unpin(id: number): Promise<readonly PinnedFolder[]> {
    if (!(await this.repository.remove(id))) {
      throw fileNotFound();
    }
    return this.list();
  }

  async reorder(ids: readonly number[]): Promise<readonly PinnedFolder[]> {
    if (!isCompleteOrder(await this.pins(), ids)) {
      throw invalidInput(ORDER_FIELD, PIN_ORDER_MESSAGE);
    }
    await this.repository.reorder(ids);
    return this.list();
  }

  async entryMoved(from: RelativePath, to: RelativePath): Promise<void> {
    const change = pinsAfterMove(
      await this.pins(),
      from,
      to,
      await this.store.nameCase(),
    );
    if (change.moved.length + change.dropped.length > 0) {
      await this.repository.relocate(
        change.moved.map(toStoredPin),
        change.dropped,
      );
    }
  }
}
