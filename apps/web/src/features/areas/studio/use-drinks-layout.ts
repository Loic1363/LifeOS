import { DEFAULT_DRINKS_LAYOUT, type DrinksLayout } from "@lifeos/contracts";
import { useSettings } from "../../../data";

export function useDrinksLayout(): DrinksLayout | null {
  const settings = useSettings();
  return (
    settings.data?.drinksLayout ??
    (settings.isError ? DEFAULT_DRINKS_LAYOUT : null)
  );
}
