import { useMemo, useState } from "react";
import { useTheme } from "../../ui";
import {
  readViewPreferences,
  type ViewBounds,
  type ViewPreferences,
  viewBoundsOf,
  writeViewPreferences,
} from "./view-preferences";

export interface ViewPreferencesState {
  readonly preferences: ViewPreferences;
  readonly bounds: ViewBounds;
  readonly show: (preferences: ViewPreferences) => void;
  readonly keep: (preferences: ViewPreferences) => void;
}

export function useViewPreferences(): ViewPreferencesState {
  const { sizesPx } = useTheme().scale;
  const bounds = useMemo(() => viewBoundsOf(sizesPx), [sizesPx]);
  const [preferences, setPreferences] = useState(() =>
    readViewPreferences(bounds),
  );
  return {
    preferences,
    bounds,
    show: setPreferences,
    keep: (next) => {
      setPreferences(next);
      writeViewPreferences(next);
    },
  };
}
