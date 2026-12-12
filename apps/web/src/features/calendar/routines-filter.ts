import { useCallback, useState } from "react";

export const ROUTINES_FILTER_KEY = "lifeos.calendar.routines";
export const ROUTINES_HIDDEN = "hidden";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function storedRoutinesShown(): boolean {
  return storage()?.getItem(ROUTINES_FILTER_KEY) !== ROUTINES_HIDDEN;
}

export function storeRoutinesShown(shown: boolean): void {
  const store = storage();
  if (store === null) {
    return;
  }
  if (shown) {
    store.removeItem(ROUTINES_FILTER_KEY);
  } else {
    store.setItem(ROUTINES_FILTER_KEY, ROUTINES_HIDDEN);
  }
}

export function useRoutinesFilter(): readonly [
  boolean,
  (shown: boolean) => void,
] {
  const [shown, setShown] = useState(storedRoutinesShown);
  const change = useCallback((next: boolean): void => {
    storeRoutinesShown(next);
    setShown(next);
  }, []);
  return [shown, change];
}
