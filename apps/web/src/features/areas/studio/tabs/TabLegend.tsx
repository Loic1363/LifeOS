import type { ReactElement } from "react";
import { MarkLegend, useWording } from "../../../../ui";
import type { DrinksTab } from "./drinks-tabs";
import { tabLegendOf } from "./tab-matrices";

export function TabLegend({ view }: { view: DrinksTab }): ReactElement | null {
  const legend = tabLegendOf(view, useWording());
  return legend === undefined ? null : <MarkLegend {...legend} />;
}
