export const DRINKS_LAYOUTS = ["tabs", "sidebar"] as const;

export type DrinksLayout = (typeof DRINKS_LAYOUTS)[number];

export const DEFAULT_DRINKS_LAYOUT: DrinksLayout = "tabs";

export function drinksLayoutNamed(text: string): DrinksLayout | null {
  return DRINKS_LAYOUTS.find((layout) => layout === text) ?? null;
}
