import { useSyncExternalStore } from "react";
import { mediaQueries } from "../../style";

function subscribeToNarrowViewport(notify: () => void): () => void {
  const narrowViewport = window.matchMedia(mediaQueries.narrow);
  narrowViewport.addEventListener("change", notify);
  return () => {
    narrowViewport.removeEventListener("change", notify);
  };
}

function isNarrowViewport(): boolean {
  return window.matchMedia(mediaQueries.narrow).matches;
}

export function useNarrowViewport(): boolean {
  return useSyncExternalStore(subscribeToNarrowViewport, isNarrowViewport);
}
