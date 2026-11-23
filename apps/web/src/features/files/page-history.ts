import type { FilesLocation } from "./files-location";

export type HistoryPlace = Omit<FilesLocation, "preview">;

export interface PageHistory {
  readonly places: readonly HistoryPlace[];
  readonly index: number;
}

export function placeOfLocation(location: FilesLocation): HistoryPlace {
  return {
    path: location.path,
    view: location.view,
    query: location.query,
    scope: location.scope,
  };
}

export function locationOfPlace(place: HistoryPlace): FilesLocation {
  return { ...place, preview: null };
}

export function isSamePlace(
  first: HistoryPlace,
  second: HistoryPlace,
): boolean {
  return (
    first.path === second.path &&
    first.view === second.view &&
    first.query === second.query &&
    first.scope === second.scope
  );
}

function isSameSearch(first: HistoryPlace, second: HistoryPlace): boolean {
  return (
    first.view === "folder" &&
    second.view === "folder" &&
    first.path === second.path &&
    first.query !== "" &&
    second.query !== ""
  );
}

export function historyOf(location: FilesLocation): PageHistory {
  return { places: [placeOfLocation(location)], index: 0 };
}

export type HistoryMove = "open" | "back" | "forward";

function isAt(
  history: PageHistory,
  index: number,
  place: HistoryPlace,
): boolean {
  const there = history.places[index];
  return there !== undefined && isSamePlace(there, place);
}

function opened(history: PageHistory, place: HistoryPlace): PageHistory {
  const current = history.places[history.index];
  const kept = history.places.slice(
    0,
    current !== undefined && isSameSearch(current, place)
      ? history.index
      : history.index + 1,
  );
  return { places: [...kept, place], index: kept.length };
}

export function historyAfterMove(
  history: PageHistory,
  location: FilesLocation,
  move: HistoryMove,
): PageHistory {
  const place = placeOfLocation(location);
  if (isAt(history, history.index, place)) {
    return history;
  }
  if (move === "back" && isAt(history, history.index - 1, place)) {
    return { ...history, index: history.index - 1 };
  }
  if (move === "forward" && isAt(history, history.index + 1, place)) {
    return { ...history, index: history.index + 1 };
  }
  return opened(history, place);
}

export function historyAfter(
  history: PageHistory,
  location: FilesLocation,
): PageHistory {
  const place = placeOfLocation(location);
  if (isAt(history, history.index - 1, place)) {
    return historyAfterMove(history, location, "back");
  }
  return historyAfterMove(history, location, "forward");
}

export function isHistoryAt(
  history: PageHistory,
  location: FilesLocation,
): boolean {
  return isAt(history, history.index, placeOfLocation(location));
}

export function placeBack(history: PageHistory): HistoryPlace | null {
  return history.places[history.index - 1] ?? null;
}

export function placeForward(history: PageHistory): HistoryPlace | null {
  return history.places[history.index + 1] ?? null;
}
