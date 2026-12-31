import { ActivityInTabs } from "../features/areas/studio/activity/ActivityInTabs";
import { BodyInTabs } from "../features/areas/studio/body/BodyInTabs";
import { HeartInTabs } from "../features/areas/studio/heart/HeartInTabs";
import { StudioDrinks } from "../features/areas/studio/StudioDrinks";
import { SleepInTabs } from "../features/areas/studio/sleep/SleepInTabs";
import { SocialInTabs } from "../features/areas/studio/social/SocialInTabs";
import { StudioInsights } from "../features/statistics/studio/StudioInsights";
import { InsightsScreen } from "../features/statistics/styled-insights";
import {
  ActivityArea,
  BodyArea,
  DrinksArea,
  HeartArea,
  SleepArea,
  SocialArea,
} from "../features/areas/styled-areas";
import { AtlasTodayFrame } from "../features/today/atlas/AtlasTodayFrame";
import { AtlasTodayHero } from "../features/today/atlas/AtlasTodayHero";
import { SourceTodayHero } from "../features/today/source/SourceTodayHero";
import { StudioTodayFrame } from "../features/today/studio/StudioTodayFrame";
import { StudioTodayHero } from "../features/today/studio/StudioTodayHero";
import { TodayFrame } from "../features/today/TodayFrame";
import { TodayHero } from "../features/today/TodayHero";
import { overrideOf, type StyleOverrides } from "../ui";

export const STYLE_OVERRIDES: StyleOverrides = {
  source: [overrideOf(TodayHero, SourceTodayHero)],
  atlas: [
    overrideOf(TodayFrame, AtlasTodayFrame),
    overrideOf(TodayHero, AtlasTodayHero),
  ],
  studio: [
    overrideOf(DrinksArea, StudioDrinks),
    overrideOf(SleepArea, SleepInTabs),
    overrideOf(SocialArea, SocialInTabs),
    overrideOf(ActivityArea, ActivityInTabs),
    overrideOf(HeartArea, HeartInTabs),
    overrideOf(BodyArea, BodyInTabs),
    overrideOf(InsightsScreen, StudioInsights),
    overrideOf(TodayFrame, StudioTodayFrame),
    overrideOf(TodayHero, StudioTodayHero),
  ],
};
