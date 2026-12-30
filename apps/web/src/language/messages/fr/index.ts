import { typeset } from "../../french-typography";
import type { Messages } from "../en";
import { charts } from "./charts";
import { common } from "./common";
import { entry } from "./entry";
import { formats } from "./formats";
import { frame } from "./frame";
import { freshStart } from "./fresh-start";
import { garmin } from "./garmin";
import { goals } from "./goals";
import { profile } from "./profile";
import { routines } from "./routines";
import { settings } from "./settings";
import { statistics } from "./statistics";
import { studioActivityTabs } from "./studio-activity-tabs";
import { studioBodyTabs } from "./studio-body-tabs";
import { studioDrinks } from "./studio-drinks";
import { studioDrinksTabs } from "./studio-drinks-tabs";
import { studioHeartTabs } from "./studio-heart-tabs";
import { studioInsights } from "./studio-insights";
import { studioSleep } from "./studio-sleep";
import { studioSleepTabs } from "./studio-sleep-tabs";
import { studioSocialTabs } from "./studio-social-tabs";
import { studioToday } from "./studio-today";
import { studioWindow } from "./studio-window";
import { today } from "./today";
import { ui } from "./shared-ui";
import { updates } from "./updates";

const messages: Messages = {
  charts,
  common,
  entry,
  formats,
  frame,
  freshStart,
  garmin,
  goals,
  profile,
  routines,
  settings,
  statistics,
  studioActivityTabs,
  studioBodyTabs,
  studioDrinks,
  studioDrinksTabs,
  studioHeartTabs,
  studioInsights,
  studioSleep,
  studioSleepTabs,
  studioSocialTabs,
  studioToday,
  studioWindow,
  today,
  ui,
  updates,
};

export const fr = typeset(messages);
