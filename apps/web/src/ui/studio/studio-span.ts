import { studioSizesPx } from "../../style";

export type StudioSpan = "wide" | "regular" | "single" | "phone";

export function studioSpanAt(width: number, onPhone: boolean): StudioSpan {
  if (onPhone) {
    return "phone";
  }
  if (width <= 0 || width >= studioSizesPx.spanWide) {
    return "wide";
  }
  return width >= studioSizesPx.spanRegular ? "regular" : "single";
}
