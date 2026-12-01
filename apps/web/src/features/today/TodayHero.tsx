import { defineOverridable } from "../../ui";
import { ClassicTodayHero } from "./ClassicTodayHero";
import type { TodayHeroProps } from "./today-hero";

export const TODAY_HERO_SLOT = "today-hero";

export const TodayHero = defineOverridable<TodayHeroProps>(
  TODAY_HERO_SLOT,
  ClassicTodayHero,
);
