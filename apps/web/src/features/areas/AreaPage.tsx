import type { CalendarDateText } from "@lifeos/contracts";
import type { ReactElement } from "react";
import type { AreaName } from "../../style";
import { EnglishScope } from "../../ui";
import { ActivityPage } from "./ActivityPage";
import { BodyPage } from "./BodyPage";
import { HeartPage } from "./HeartPage";
import { DrinksArea, SleepArea, SocialArea } from "./styled-areas";
import { FIRST_VIEW, type AreaViews } from "./area-views";

export interface AreaPageProps {
  area: Exclude<AreaName, "learning" | "gym">;
  now?: () => Date;
  views?: AreaViews;
  onEditLastDrink?: (day: CalendarDateText) => void;
  onLogOuting?: () => void;
}

export function AreaPage({
  area,
  now,
  views = FIRST_VIEW,
  onEditLastDrink,
  onLogOuting,
}: AreaPageProps): ReactElement {
  switch (area) {
    case "body":
      return (
        <EnglishScope>
          <BodyPage />
        </EnglishScope>
      );
    case "drinks":
      return (
        <DrinksArea
          views={views}
          {...(now === undefined ? {} : { now })}
          {...(onEditLastDrink === undefined ? {} : { onEditLastDrink })}
        />
      );
    case "social":
      return (
        <SocialArea
          views={views}
          {...(onLogOuting === undefined ? {} : { onLogOuting })}
        />
      );
    case "sleep":
      return <SleepArea views={views} />;
    case "activity":
      return (
        <EnglishScope>
          <ActivityPage />
        </EnglishScope>
      );
    case "heart":
      return (
        <EnglishScope>
          <HeartPage />
        </EnglishScope>
      );
  }
}
