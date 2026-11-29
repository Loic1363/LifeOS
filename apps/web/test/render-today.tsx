import { render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { createDataClient, DataProvider } from "../src/data";
import { GoalsPanelProvider } from "../src/features/goals/GoalsPanelProvider";
import type { AreaName } from "../src/style";
import { TodayPage } from "../src/features/today/TodayPage";

export const TEST_AUTOSAVE_DELAY_MILLISECONDS = 20;

export interface RenderTodayOptions {
  readonly now?: () => Date;
  readonly onStartRoutine?: (routineId: number) => void;
  readonly onOpenArea?: (area: AreaName) => void;
  readonly onOpenPlans?: () => void;
  readonly editLastDrinkOn?: string;
  readonly strict?: boolean;
}

export function renderToday({
  now,
  onStartRoutine,
  onOpenArea,
  onOpenPlans,
  editLastDrinkOn,
  strict = false,
}: RenderTodayOptions = {}): void {
  const page = (
    <DataProvider client={createDataClient({ retries: 0 })}>
      <GoalsPanelProvider
        autosaveDelayMilliseconds={TEST_AUTOSAVE_DELAY_MILLISECONDS}
      >
        <TodayPage
          autosaveDelayMilliseconds={TEST_AUTOSAVE_DELAY_MILLISECONDS}
          {...(now === undefined ? {} : { now })}
          {...(onStartRoutine === undefined ? {} : { onStartRoutine })}
          {...(onOpenArea === undefined ? {} : { onOpenArea })}
          {...(onOpenPlans === undefined ? {} : { onOpenPlans })}
          {...(editLastDrinkOn === undefined ? {} : { editLastDrinkOn })}
        />
      </GoalsPanelProvider>
    </DataProvider>
  );
  render(strict ? <StrictMode>{page}</StrictMode> : page);
}

export async function findDayCards(): Promise<HTMLElement> {
  const section = await screen.findByRole("region", { name: "Day" });
  await within(section).findAllByRole("article");
  return section;
}

export function kpi(label: string): HTMLElement {
  const figures = screen.getByRole("region", { name: "Key figures" });
  const card = within(figures)
    .getAllByRole("article")
    .find((article) => within(article).queryByRole("heading", { name: label }));
  if (card === undefined) {
    throw new Error(`No KPI card is named ${label}`);
  }
  return card;
}

export function dayCard(title: string): HTMLElement {
  const section = screen.getByRole("region", { name: "Day" });
  const card = within(section)
    .getAllByRole("article")
    .find((article) => within(article).queryByRole("heading", { name: title }));
  if (card === undefined) {
    throw new Error(`No day card is titled ${title}`);
  }
  return card;
}

export function progress(): HTMLElement {
  return screen.getByRole("region", { name: "Progress" });
}

export function milestone(): HTMLElement {
  return screen.getByRole("region", { name: "Milestone and records" });
}

export function stretch(): HTMLElement {
  return screen.getByRole("region", { name: "Alcohol-free stretch" });
}

export function weekRecap(name = "This week"): HTMLElement {
  return screen.getByRole("region", { name });
}
