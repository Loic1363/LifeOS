import { defineOverridable } from "../../ui";
import { ClassicTodayFrame } from "./ClassicTodayFrame";
import type { TodayFrameProps } from "./today-frame";

export const TODAY_FRAME_SLOT = "today-frame";

export const TodayFrame = defineOverridable<TodayFrameProps>(
  TODAY_FRAME_SLOT,
  ClassicTodayFrame,
);
