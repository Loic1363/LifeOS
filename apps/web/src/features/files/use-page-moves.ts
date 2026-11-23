import { useState } from "react";
import type { FilesLocation } from "./files-location";
import {
  expandedAfterToggle,
  expandedToShow,
  type ExpandedFolders,
  ONLY_THE_ROOT,
} from "./folder-tree";
import {
  historyAfter,
  historyAfterMove,
  type HistoryMove,
  historyOf,
  type HistoryPlace,
  isHistoryAt,
  placeBack,
  placeForward,
} from "./page-history";

export interface PageMoves {
  readonly back: HistoryPlace | null;
  readonly forward: HistoryPlace | null;
  readonly expanded: ExpandedFolders;
  readonly announce: (move: HistoryMove) => void;
  readonly toggleFolder: (path: string, open: boolean) => void;
}

export function usePageMoves(location: FilesLocation): PageMoves {
  const [history, setHistory] = useState(() => historyOf(location));
  const [pendingMove, setPendingMove] = useState<HistoryMove | null>(null);
  const [expanded, setExpanded] = useState<ExpandedFolders>(() =>
    expandedToShow(ONLY_THE_ROOT, location.path),
  );
  const [seenPath, setSeenPath] = useState(location.path);

  if (!isHistoryAt(history, location)) {
    setHistory(
      pendingMove === null
        ? historyAfter(history, location)
        : historyAfterMove(history, location, pendingMove),
    );
    setPendingMove(null);
  }
  if (location.path !== seenPath) {
    setSeenPath(location.path);
    setExpanded(expandedToShow(expanded, location.path));
  }

  return {
    back: placeBack(history),
    forward: placeForward(history),
    expanded,
    announce: setPendingMove,
    toggleFolder: (path, open) => {
      setExpanded(expandedAfterToggle(expanded, path, open));
    },
  };
}
