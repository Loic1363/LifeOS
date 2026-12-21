import { CupHotIcon } from "@solar-icons/react/linear/cup-hot";
import { FireIcon } from "@solar-icons/react/linear/fire";
import { ScaleIcon } from "@solar-icons/react/linear/scale";
import { WaterdropIcon } from "@solar-icons/react/linear/waterdrop";
import { WineglassIcon } from "@solar-icons/react/linear/wineglass";

export const DRINKS_TABS = [
  "alcohol",
  "water",
  "coffee",
  "energy",
  "weight",
] as const;

export type DrinksTab = (typeof DRINKS_TABS)[number];

const FIRST: DrinksTab = "alcohol";

const TABS_OF_FORMER_VIEWS: Readonly<Record<string, DrinksTab>> = {
  overview: "alcohol",
  drinks: "alcohol",
  "alcohol-free": "alcohol",
  soda: "energy",
};

export const DRINKS_GLYPHS = {
  alcohol: WineglassIcon,
  water: WaterdropIcon,
  coffee: CupHotIcon,
  energy: FireIcon,
  weight: ScaleIcon,
} as const;

export function drinksTabOf(requested: string | null): DrinksTab {
  return (
    DRINKS_TABS.find((tab) => tab === requested) ??
    TABS_OF_FORMER_VIEWS[requested ?? ""] ??
    FIRST
  );
}

export function addressedTab(tab: string): string | null {
  return tab === FIRST ? null : tab;
}
