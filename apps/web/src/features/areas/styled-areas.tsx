import type { CalendarDateText } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { defineOverridable, EnglishScope } from "../../ui";
import type { AreaViews } from "./area-views";
import { DrinksPage } from "./DrinksPage";
import { SleepPage } from "./SleepPage";
import { SocialPage } from "./SocialPage";

export interface DrinksAreaProps {
  views: AreaViews;
  now?: () => Date;
  onEditLastDrink?: (day: CalendarDateText) => void;
}

export interface SleepAreaProps {
  views: AreaViews;
}

export interface SocialAreaProps {
  views: AreaViews;
  onLogOuting?: () => void;
}

function EnglishDrinksPage({
  now,
  onEditLastDrink,
}: DrinksAreaProps): ReactElement {
  return (
    <EnglishScope>
      <DrinksPage
        {...(now === undefined ? {} : { now })}
        {...(onEditLastDrink === undefined ? {} : { onEditLastDrink })}
      />
    </EnglishScope>
  );
}

function EnglishSleepPage(): ReactElement {
  return (
    <EnglishScope>
      <SleepPage />
    </EnglishScope>
  );
}

function EnglishSocialPage(): ReactElement {
  return (
    <EnglishScope>
      <SocialPage />
    </EnglishScope>
  );
}

export const DrinksArea = defineOverridable("drinks area", EnglishDrinksPage);
export const SleepArea = defineOverridable<SleepAreaProps>(
  "sleep area",
  EnglishSleepPage,
);
export const SocialArea = defineOverridable<SocialAreaProps>(
  "social area",
  EnglishSocialPage,
);
