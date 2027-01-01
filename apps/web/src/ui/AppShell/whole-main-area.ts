import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from "react";

export type ReleaseMainArea = () => void;

export type ClaimMainArea = () => ReleaseMainArea;

export const WholeMainAreaContext = createContext<ClaimMainArea | null>(null);

export function useMainAreaClaims(): [boolean, ClaimMainArea] {
  const [claims, setClaims] = useState(0);
  const claim = useCallback((): ReleaseMainArea => {
    setClaims((count) => count + 1);
    return () => {
      setClaims((count) => count - 1);
    };
  }, []);
  return [claims > 0, claim];
}

export function useWholeMainArea(): void {
  const claim = useContext(WholeMainAreaContext);
  useLayoutEffect(() => (claim === null ? undefined : claim()), [claim]);
}
