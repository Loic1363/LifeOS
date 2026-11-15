import { useEffect, useState } from "react";

export const SEARCH_DEBOUNCE_MILLISECONDS = 350;

export function useDebouncedValue<Value>(
  value: Value,
  delayMilliseconds: number = SEARCH_DEBOUNCE_MILLISECONDS,
): Value {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(value);
    }, delayMilliseconds);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMilliseconds]);

  return settled;
}
