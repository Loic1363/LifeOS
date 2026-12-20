import { studioSizesPx } from "../../style";

export type StudioSpan = "wide" | "regular" | "folded" | "single" | "phone";

export function studioSpanAt(width: number, onPhone: boolean): StudioSpan {
  if (onPhone) {
    return "phone";
  }
  if (width <= 0 || width >= studioSizesPx.spanWide) {
    return "wide";
  }
  if (width >= studioSizesPx.spanRegular) {
    return "regular";
  }
  return width >= studioSizesPx.spanFolded ? "folded" : "single";
}

export function listStaysOpenAt(span: StudioSpan): boolean {
  return span === "wide" || span === "regular";
}

export function isTightAt(span: StudioSpan): boolean {
  return span === "regular" || span === "folded";
}

export function fillsWindowAt(span: StudioSpan): boolean {
  return span === "wide" || isTightAt(span);
}
