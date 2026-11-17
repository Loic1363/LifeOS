const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const HEX_DIGITS = 8;

export type PixelRows = readonly (readonly (string | null)[])[];

export function digestOf(rows: PixelRows): string {
  let hash = FNV_OFFSET;
  let drawn = 0;
  const feed = (text: string): void => {
    for (let index = 0; index < text.length; index++) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, FNV_PRIME);
    }
  };
  for (const row of rows) {
    for (const color of row) {
      if (color !== null) {
        drawn += 1;
      }
      feed(color ?? "");
      feed(",");
    }
    feed(";");
  }
  const hex = (hash >>> 0).toString(16).padStart(HEX_DIGITS, "0");
  return `${hex}:${String(drawn)}`;
}
