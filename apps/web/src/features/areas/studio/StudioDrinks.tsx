import type { ReactElement } from "react";
import { useWording } from "../../../ui";
import type { DrinksAreaProps } from "../styled-areas";
import { DrinksInSidebar } from "./DrinksInSidebar";
import { DrinksInTabs } from "./tabs/DrinksInTabs";
import { useDrinksLayout } from "./use-drinks-layout";
import { useStudioDrinksData } from "./use-studio-drinks-data";

export function StudioDrinks(props: DrinksAreaProps): ReactElement | null {
  const layout = useDrinksLayout();
  const queries = useStudioDrinksData(useWording().language);
  if (layout === null) {
    return null;
  }
  return layout === "tabs" ? (
    <DrinksInTabs {...props} {...queries} />
  ) : (
    <DrinksInSidebar {...props} {...queries} />
  );
}
