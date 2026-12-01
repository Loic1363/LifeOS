import { SourceTodayHero } from "../features/today/source/SourceTodayHero";
import { TodayHero } from "../features/today/TodayHero";
import { overrideOf, type StyleOverrides } from "../ui";

export const STYLE_OVERRIDES: StyleOverrides = {
  source: [overrideOf(TodayHero, SourceTodayHero)],
};
