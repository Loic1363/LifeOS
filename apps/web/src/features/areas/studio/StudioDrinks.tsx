import type { ReactElement } from "react";
import { useWording } from "../../../ui";
import type { DrinksAreaProps } from "../styled-areas";
import { DrinksInTabs } from "./tabs/DrinksInTabs";
import { useStudioDrinksData } from "./use-studio-drinks-data";

export function StudioDrinks(props: DrinksAreaProps): ReactElement {
  const queries = useStudioDrinksData(useWording().language);
  return <DrinksInTabs {...props} {...queries} />;
}
