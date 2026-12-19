import type { DrinksData } from "../use-drinks-data";
import type { DrinksAverages, PeriodAverage } from "./recent-averages";

export interface StudioDrinksData extends DrinksData {
  readonly averages: DrinksAverages & { readonly soda: PeriodAverage | null };
}
