import type { CalendarDateText } from "@lifeos/contracts";
import type { ReactElement } from "react";
import type { AreaName } from "../../style";
import { ActivityPage } from "./ActivityPage";
import { BodyPage } from "./BodyPage";
import { DrinksPage } from "./DrinksPage";
import { HeartPage } from "./HeartPage";
import { SleepPage } from "./SleepPage";
import { SocialPage } from "./SocialPage";

export interface AreaPageProps {
  area: Exclude<AreaName, "learning" | "gym">;
  now?: () => Date;
  onEditLastDrink?: (day: CalendarDateText) => void;
}

export function AreaPage({
  area,
  now,
  onEditLastDrink,
}: AreaPageProps): ReactElement {
  switch (area) {
    case "body":
      return <BodyPage />;
    case "drinks":
      return (
        <DrinksPage
          {...(now === undefined ? {} : { now })}
          {...(onEditLastDrink === undefined ? {} : { onEditLastDrink })}
        />
      );
    case "social":
      return <SocialPage />;
    case "sleep":
      return <SleepPage />;
    case "activity":
      return <ActivityPage />;
    case "heart":
      return <HeartPage />;
  }
}
