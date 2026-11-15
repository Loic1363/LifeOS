import { useSyncExternalStore } from "react";
import { mediaQueries } from "../../style";

export type WidthClass = "compact" | "split" | "wide";

const WIDTH_QUERIES = [mediaQueries.belowSplit, mediaQueries.belowWide];

function subscribeToWidth(notify: () => void): () => void {
  const lists = WIDTH_QUERIES.map((query) => window.matchMedia(query));
  for (const list of lists) {
    list.addEventListener("change", notify);
  }
  return () => {
    for (const list of lists) {
      list.removeEventListener("change", notify);
    }
  };
}

export function currentWidthClass(): WidthClass {
  if (window.matchMedia(mediaQueries.belowSplit).matches) {
    return "compact";
  }
  return window.matchMedia(mediaQueries.belowWide).matches ? "split" : "wide";
}

export function useWidthClass(): WidthClass {
  return useSyncExternalStore(subscribeToWidth, currentWidthClass);
}
