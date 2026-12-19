import { BottleIcon } from "@solar-icons/react/linear/bottle";
import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { CupHotIcon } from "@solar-icons/react/linear/cup-hot";
import { FireIcon } from "@solar-icons/react/linear/fire";
import { ScaleIcon } from "@solar-icons/react/linear/scale";
import { WaterdropIcon } from "@solar-icons/react/linear/waterdrop";
import { WidgetIcon } from "@solar-icons/react/linear/widget";
import { WineglassIcon } from "@solar-icons/react/linear/wineglass";
import type { Wording } from "../../../style";
import type { PhoneTab, SourceEntry, SourceSection } from "../../../ui";
import type { AreaViews } from "../area-views";

export const DRINKS_VIEWS = [
  "overview",
  "drinks",
  "alcohol-free",
  "energy",
  "water",
  "coffee",
  "soda",
  "weight",
] as const;

export type DrinksView = (typeof DRINKS_VIEWS)[number];

const FIRST: DrinksView = "overview";

export function drinksViewOf(requested: string | null): DrinksView {
  return DRINKS_VIEWS.find((view) => view === requested) ?? FIRST;
}

export function addressedView(view: string): string | null {
  return view === FIRST ? null : view;
}

export type DrinksValues = Partial<Readonly<Record<DrinksView, string>>>;

const GLYPHS = {
  overview: WidgetIcon,
  drinks: WineglassIcon,
  "alcohol-free": CheckCircleIcon,
  energy: FireIcon,
  water: WaterdropIcon,
  coffee: CupHotIcon,
  soda: BottleIcon,
  weight: ScaleIcon,
} as const;

export function drinksLabelOf(view: DrinksView, { messages }: Wording): string {
  const { views } = messages.studioDrinks;
  return view === "alcohol-free" ? views.alcoholFree : views[view];
}

export function drinksSections(
  values: DrinksValues,
  views: AreaViews,
  wording: Wording,
): readonly SourceSection[] {
  const { sections } = wording.messages.studioDrinks;
  const entry = (view: DrinksView): SourceEntry => ({
    key: view,
    label: drinksLabelOf(view, wording),
    href: views.hrefOf(addressedView(view)),
    glyph: GLYPHS[view],
    value: values[view],
  });
  return [
    { key: "first", label: null, entries: [entry("overview")] },
    {
      key: "alcohol",
      label: sections.alcoholThisMonth,
      entries: [entry("drinks"), entry("alcohol-free"), entry("energy")],
    },
    {
      key: "other",
      label: sections.otherDrinksToday,
      entries: [entry("water"), entry("coffee"), entry("soda")],
    },
    {
      key: "body",
      label: sections.bodyThisMonth,
      entries: [entry("weight")],
    },
  ];
}

export function drinksTabs(wording: Wording): readonly PhoneTab[] {
  const { sections } = wording.messages.studioDrinks;
  const single = (view: DrinksView): PhoneTab => ({
    key: view,
    label: drinksLabelOf(view, wording),
    glyph: GLYPHS[view],
    entries: [view],
  });
  return [
    single("overview"),
    {
      key: "alcohol",
      label: sections.alcohol,
      glyph: WineglassIcon,
      entries: ["drinks", "alcohol-free", "energy"],
    },
    single("water"),
    single("coffee"),
    single("weight"),
  ];
}
