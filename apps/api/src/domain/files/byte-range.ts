export type ByteRange =
  | { readonly kind: "whole" }
  | { readonly kind: "partial"; readonly start: number; readonly end: number }
  | { readonly kind: "unsatisfiable" };

const WHOLE: ByteRange = { kind: "whole" };
const UNSATISFIABLE: ByteRange = { kind: "unsatisfiable" };
const BYTES_UNIT = /^bytes=(\d*)-(\d*)$/;

function suffixRange(length: number, size: number): ByteRange {
  return length === 0 || size === 0
    ? UNSATISFIABLE
    : { kind: "partial", start: Math.max(size - length, 0), end: size - 1 };
}

export function parseByteRange(
  header: string | undefined,
  size: number,
): ByteRange {
  const match = BYTES_UNIT.exec(header?.trim() ?? "");
  if (match === null) {
    return WHOLE;
  }
  const [, first = "", last = ""] = match;
  if (first === "") {
    return last === "" ? WHOLE : suffixRange(Number(last), size);
  }
  const start = Number(first);
  if (start >= size) {
    return UNSATISFIABLE;
  }
  const end = last === "" ? size - 1 : Math.min(Number(last), size - 1);
  return end < start ? WHOLE : { kind: "partial", start, end };
}

export function rangeLength(range: ByteRange, size: number): number {
  return range.kind === "partial" ? range.end - range.start + 1 : size;
}
