import { render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { STYLE_OVERRIDES } from "../src/app/style-overrides";
import { createDataClient, DataProvider } from "../src/data";
import { GoalsPanelProvider } from "../src/features/goals/GoalsPanelProvider";
import { CLASSIC_STYLE_ID, type AreaName } from "../src/style";
import { InterfaceStyleProvider } from "../src/ui";
import { TodayPage } from "../src/features/today/TodayPage";

export const TEST_AUTOSAVE_DELAY_MILLISECONDS = 20;

export interface RenderTodayOptions {
  readonly now?: () => Date;
  readonly onStartRoutine?: (routineId: number) => void;
  readonly onOpenArea?: (area: AreaName) => void;
  readonly onOpenPlans?: () => void;
  readonly onPlanRoutine?: () => void;
  readonly editLastDrinkOn?: string;
  readonly strict?: boolean;
  readonly styleId?: string;
}

export function renderToday({
  now,
  onStartRoutine,
  onOpenArea,
  onOpenPlans,
  onPlanRoutine,
  editLastDrinkOn,
  strict = false,
  styleId = CLASSIC_STYLE_ID,
}: RenderTodayOptions = {}): void {
  const page = (
    <InterfaceStyleProvider styleId={styleId} overrides={STYLE_OVERRIDES}>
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
            {...(onPlanRoutine === undefined ? {} : { onPlanRoutine })}
            {...(editLastDrinkOn === undefined ? {} : { editLastDrinkOn })}
          />
        </GoalsPanelProvider>
      </DataProvider>
    </InterfaceStyleProvider>
  );
  render(strict ? <StrictMode>{page}</StrictMode> : page);
}

export async function findDayList(): Promise<HTMLElement> {
  const section = await screen.findByRole("region", { name: "Day" });
  await within(section).findAllByRole("listitem");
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

export function dayLine(name: string): HTMLElement {
  const section = screen.getByRole("region", { name: "Day" });
  return within(section).getByRole("listitem", { name });
}

export function dayGroup(title: string): HTMLElement {
  const section = screen.getByRole("region", { name: "Day" });
  return within(section).getByRole("region", { name: title });
}

export function dayGroupLines(title: string): readonly string[] {
  return within(dayGroup(title))
    .getAllByRole("listitem")
    .map((line) => line.getAttribute("aria-label") ?? "");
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
