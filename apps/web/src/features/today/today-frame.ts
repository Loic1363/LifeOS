import type { ReactNode } from "react";
import type { TodayHeroProps } from "./today-hero";

export interface TodayFrameProps {
  readonly hero: TodayHeroProps;
  readonly children: ReactNode;
}
