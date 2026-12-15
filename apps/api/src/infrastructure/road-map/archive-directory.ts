import { UnreadableArchive } from "./archive-header.js";

export interface DirectoryEntry {
  readonly tileId: number;
  readonly offset: number;
  readonly length: number;
  readonly runLength: number;
}

const SEVEN_BITS = 128;
const MOST_ENTRIES = 1_000_000;

class VariableWidthReader {
  private position = 0;

  constructor(private readonly bytes: Uint8Array) {}

  next(): number {
    let value = 0;
    let scale = 1;
    for (;;) {
      const byte = this.bytes[this.position];
      if (byte === undefined) {
        throw new UnreadableArchive("a directory is cut short");
      }
      this.position += 1;
      value += (byte % SEVEN_BITS) * scale;
      if (!Number.isSafeInteger(value)) {
        throw new UnreadableArchive("a directory holds a number out of range");
      }
      if (byte < SEVEN_BITS) {
        return value;
      }
      scale *= SEVEN_BITS;
    }
  }

  take(count: number): readonly number[] {
    return Array.from({ length: count }, () => this.next());
  }
}

export function readDirectory(bytes: Uint8Array): readonly DirectoryEntry[] {
  const reader = new VariableWidthReader(bytes);
  const count = reader.next();
  if (count > MOST_ENTRIES) {
    throw new UnreadableArchive("a directory is too large");
  }
  const steps = reader.take(count);
  const runLengths = reader.take(count);
  const lengths = reader.take(count);
  const offsets = reader.take(count);
  let tileId = 0;
  let following = 0;
  return steps.map((step, index) => {
    const length = lengths[index] ?? 0;
    const written = offsets[index] ?? 0;
    const offset = written === 0 ? following : written - 1;
    tileId += step;
    following = offset + length;
    return { tileId, offset, length, runLength: runLengths[index] ?? 0 };
  });
}

export function entryHolding(
  entries: readonly DirectoryEntry[],
  tileId: number,
): DirectoryEntry | null {
  let first = 0;
  let last = entries.length - 1;
  while (first <= last) {
    const middle = Math.floor((first + last) / 2);
    if ((entries[middle]?.tileId ?? 0) <= tileId) {
      first = middle + 1;
    } else {
      last = middle - 1;
    }
  }
  const entry = entries[last];
  if (entry === undefined) {
    return null;
  }
  const leadsToALeaf = entry.runLength === 0;
  return leadsToALeaf || tileId < entry.tileId + entry.runLength ? entry : null;
}
