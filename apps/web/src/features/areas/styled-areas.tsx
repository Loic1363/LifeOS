import type { CalendarDateText } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { defineOverridable, EnglishScope } from "../../ui";
import { ActivityPage } from "./ActivityPage";
import type { AreaViews } from "./area-views";
import { BodyPage } from "./BodyPage";
import { DrinksPage } from "./DrinksPage";
import { HeartPage } from "./HeartPage";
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

export interface GarminAreaProps {
  views: AreaViews;
}

export interface BodyAreaProps {
  views: AreaViews;
}

function EnglishBodyPage(): ReactElement {
  return (
    <EnglishScope>
      <BodyPage />
    </EnglishScope>
  );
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

function EnglishActivityPage(): ReactElement {
  return (
    <EnglishScope>
      <ActivityPage />
    </EnglishScope>
  );
}

function EnglishHeartPage(): ReactElement {
  return (
    <EnglishScope>
      <HeartPage />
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
export const ActivityArea = defineOverridable<GarminAreaProps>(
  "activity area",
  EnglishActivityPage,
);
export const HeartArea = defineOverridable<GarminAreaProps>(
  "heart area",
  EnglishHeartPage,
);
export const BodyArea = defineOverridable<BodyAreaProps>(
  "body area",
  EnglishBodyPage,
);
