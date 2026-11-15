import { useNarrowViewport, useWidthClass } from "../../ui";

export type EntryLayout = "narrow" | "compact" | "wide";

export function useEntryLayout(): EntryLayout {
  const narrow = useNarrowViewport();
  const widthClass = useWidthClass();
  if (narrow) {
    return "narrow";
  }
  return widthClass === "compact" ? "compact" : "wide";
}
