import { PenIcon } from "@solar-icons/react/linear/pen";
import type { ReactElement } from "react";
import { toLocalDate } from "../../../../data";
import {
  MiniColumns,
  StudioButton,
  StudioTabs,
  useWording,
} from "../../../../ui";
import { useOpenGoals } from "../../../goals/GoalsPanelProvider";
import { useTickingClock } from "../../../today/use-ticking-clock";
import { LoadFailure } from "../../LoadFailure";
import type { DrinksAreaProps } from "../../styled-areas";
import { AlcoholTab } from "./AlcoholTab";
import { DailyTab } from "./DailyTab";
import {
  addressedTab,
  DRINKS_GLYPHS,
  DRINKS_TABS,
  drinksTabOf,
} from "./drinks-tabs";
import { EnergyTab } from "./EnergyTab";
import type { StudioDrinksData } from "../studio-drinks-data";
import { tabAccentOf, tabSummaryOf } from "./tab-summaries";
import type { StudioDrinksQueries } from "../use-studio-drinks-data";
import { WeightTab } from "./WeightTab";

const currentTime = (): Date => new Date();

function EditLastDrink({
  data,
  onEditLastDrink,
}: {
  data: StudioDrinksData;
  onEditLastDrink: NonNullable<DrinksAreaProps["onEditLastDrink"]>;
}): ReactElement {
  const { studioDrinks, studioDrinksTabs } = useWording().messages;
  const { stretch } = data;
  const day = stretch?.state === "counting" ? stretch.lastDrinkDay : null;
  return (
    <StudioButton
      glyph={PenIcon}
      label={studioDrinks.editLastDrink}
      labelled
      disabled={stretch === undefined}
      unavailable={
        stretch !== undefined && day === null
          ? studioDrinksTabs.noDrinkToEdit
          : undefined
      }
      onClick={() => {
        if (day !== null) {
          onEditLastDrink(day);
        }
      }}
    />
  );
}

export function DrinksInTabs({
  views,
  now = currentTime,
  onEditLastDrink,
  data,
  allQueries,
}: DrinksAreaProps & StudioDrinksQueries): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioDrinksTabs;
  const openGoals = useOpenGoals();
  const instant = useTickingClock(now);
  const current = drinksTabOf(views.current);

  const openTab = (): ReactElement => {
    switch (current) {
      case "alcohol":
        return <AlcoholTab data={data} now={now} onEditGoals={openGoals} />;
      case "water":
      case "coffee":
        return <DailyTab data={data} view={current} />;
      case "energy":
        return <EnergyTab data={data} />;
      case "weight":
        return <WeightTab data={data} />;
    }
  };

  return (
    <StudioTabs
      title={messages.studioDrinks.title}
      subtitle={
        data.today === undefined
          ? messages.common.loading
          : formats.formatCapitalized(
              formats.formatFullDate(toLocalDate(data.today)),
            )
      }
      label={words.tabList}
      area="drinks"
      actions={
        onEditLastDrink !== undefined && (
          <EditLastDrink data={data} onEditLastDrink={onEditLastDrink} />
        )
      }
      tabs={DRINKS_TABS.map((key) => {
        const summary = tabSummaryOf(key, data, instant, wording);
        return {
          key,
          label: words.tabs[key],
          href: views.hrefOf(addressedTab(key)),
          glyph: DRINKS_GLYPHS[key],
          value: summary.value,
          unit: summary.unit,
          accent: tabAccentOf(summary.tone),
          chart: <MiniColumns columns={summary.columns} tone={summary.tone} />,
        };
      })}
      current={current}
      onOpen={(key) => {
        views.open(addressedTab(key));
      }}
    >
      {() => (
        <>
          <LoadFailure
            queries={allQueries}
            message={messages.studioDrinks.loadFailed}
          />
          {openTab()}
        </>
      )}
    </StudioTabs>
  );
}
