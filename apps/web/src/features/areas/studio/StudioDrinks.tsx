import type { CalendarDateText, GoalsResponse } from "@lifeos/contracts";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { Tuning2Icon } from "@solar-icons/react/linear/tuning-2";
import { useState, type ReactElement } from "react";
import { toLocalDate } from "../../../data";
import type { Wording } from "../../../style";
import {
  StudioButton,
  StudioWindow,
  useWording,
  type StudioSpan,
} from "../../../ui";
import { useOpenGoals } from "../../goals/GoalsPanelProvider";
import { LoadFailure } from "../LoadFailure";
import type { DrinksAreaProps } from "../styled-areas";
import { useDrinksData } from "../use-drinks-data";
import { dailyChartOf } from "./drinks-figures";
import {
  AlcoholFreeSubPage,
  DailySubPage,
  DrinksSubPage,
  EnergySubPage,
  WeightSubPage,
} from "./DrinksCharts";
import { DrinksOverview } from "./DrinksOverview";
import {
  addressedView,
  drinksLabelOf,
  drinksSections,
  drinksTabs,
  drinksViewOf,
  type DrinksValues,
} from "./drinks-views";
import { recentAverage } from "./recent-averages";
import type { StudioDrinksData } from "./studio-drinks-data";
import { useDrinksAverages } from "./use-averages";

const currentTime = (): Date => new Date();

function valuesOf(data: StudioDrinksData, wording: Wording): DrinksValues {
  const { formats } = wording;
  const { statistics, days, averages, loading } = data;
  return {
    ...(statistics === undefined
      ? {}
      : {
          drinks: formats.formatFigure(statistics.month.alcoholicDrinks),
          "alcohol-free": formats.formatFigure(
            statistics.month.alcoholFreeDays,
          ),
          energy: formats.kilocaloriesParts(statistics.month.alcoholicKcal)
            .value,
          weight: formats.formatWeightImpactChange(
            statistics.weightImpact.monthKg,
          ),
        }),
    ...(loading || days.length === 0
      ? {}
      : {
          water: dailyChartOf("water", days, averages.water, wording).today,
          coffee: formats.formatFigure(days.at(-1)?.coffeeCups ?? 0),
          soda: dailyChartOf("soda", days, averages.soda, wording).today,
        }),
  };
}

function GoalsFoot({
  goals,
}: {
  goals: GoalsResponse | undefined;
}): ReactElement | null {
  const words = useWording().messages.studioDrinks.goals;
  if (goals === undefined) {
    return null;
  }
  const { weeklyDrinkLimit, weeklyAlcoholFreeDays } = goals;
  return (
    <>
      <p>{words.title}</p>
      {weeklyDrinkLimit === null && weeklyAlcoholFreeDays === null && (
        <p>{words.none}</p>
      )}
      {weeklyDrinkLimit !== null && <p>{words.drinks(weeklyDrinkLimit)}</p>}
      {weeklyAlcoholFreeDays !== null && (
        <p>{words.alcoholFree(weeklyAlcoholFreeDays)}</p>
      )}
    </>
  );
}

export function StudioDrinks({
  views,
  now = currentTime,
  onEditLastDrink,
}: DrinksAreaProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioDrinks;
  const openGoals = useOpenGoals();
  const shown = useDrinksData(wording.language);
  const { averages, averageQueries } = useDrinksAverages(shown.today);
  const data: StudioDrinksData = {
    ...shown,
    averages: {
      ...averages,
      soda: recentAverage(shown.days.map((day) => day.sodaMl)),
    },
  };
  const [picked, setPicked] = useState<CalendarDateText | null>(null);
  const view = drinksViewOf(views.current);
  const chosen = picked ?? data.today;
  const shownDay = view === "overview" ? chosen : data.today;
  const lastDrinkDay =
    data.stretch?.state === "counting" ? data.stretch.lastDrinkDay : null;

  const pageAt = (span: StudioSpan): ReactElement => {
    switch (view) {
      case "overview":
        return (
          <DrinksOverview
            data={data}
            chosen={chosen}
            span={span}
            now={now}
            onChoose={setPicked}
          />
        );
      case "drinks":
        return <DrinksSubPage data={data} />;
      case "alcohol-free":
        return <AlcoholFreeSubPage data={data} now={now} />;
      case "energy":
        return <EnergySubPage data={data} />;
      case "water":
      case "coffee":
      case "soda":
        return <DailySubPage data={data} view={view} />;
      case "weight":
        return <WeightSubPage data={data} />;
    }
  };

  return (
    <StudioWindow
      area={words.title}
      title={view === "overview" ? words.title : drinksLabelOf(view, wording)}
      subtitle={
        shownDay === undefined
          ? messages.common.loading
          : formats.formatCapitalized(
              formats.formatFullDate(toLocalDate(shownDay)),
            )
      }
      current={view}
      sections={drinksSections(valuesOf(data, wording), views, wording)}
      tabs={drinksTabs(wording)}
      foot={<GoalsFoot goals={data.goals} />}
      actions={
        <>
          {onEditLastDrink !== undefined && lastDrinkDay !== null && (
            <StudioButton
              glyph={PenIcon}
              label={words.editLastDrink}
              labelled
              onClick={() => {
                onEditLastDrink(lastDrinkDay);
              }}
            />
          )}
          <StudioButton
            glyph={Tuning2Icon}
            label={words.editGoals}
            onClick={openGoals}
          />
        </>
      }
      onOpen={(key) => {
        views.open(addressedView(key));
      }}
    >
      {(span) => (
        <>
          <LoadFailure
            queries={[...data.queries, ...averageQueries]}
            message={words.loadFailed}
          />
          {pageAt(span)}
        </>
      )}
    </StudioWindow>
  );
}
