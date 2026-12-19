import type { RouteObject } from "react-router";
import { ShopPage } from "../features/milestones/ShopPage";
import { AppLayout } from "./AppLayout";
import { AreaRoute } from "./AreaRoute";
import { CalendarRoute } from "./CalendarRoute";
import { FilesRoute } from "./FilesRoute";
import { GuidedRoute } from "./GymRoutes";
import {
  AftermathRoute,
  AllSeriesRoute,
  BestDaysRoute,
  DriversRoute,
  InsightsRoute,
  MyChartsRoute,
  ProgressRoute,
} from "./InsightsRoutes";
import { AchievementsRoute, CharacterRoute } from "./MilestonesRoutes";
import { NotFoundRoute } from "./NotFoundRoute";
import { FormerPlansRoute, PlansRoute } from "./PlansRoute";
import {
  ACHIEVEMENTS_PATH,
  AREA_PATH,
  BOOK_VOCABULARY_PATH,
  CALENDAR_PATH,
  CHARACTER_PATH,
  FILES_FOLDER_PATH,
  FILES_PATH,
  GUIDED_ROUTINE_PATH,
  FORMER_PLANS_PATH,
  INSIGHTS_AFTERMATH_PATH,
  INSIGHTS_ALL_SERIES_PATH,
  INSIGHTS_BEST_DAYS_PATH,
  INSIGHTS_DRIVERS_PATH,
  INSIGHTS_MY_CHARTS_PATH,
  INSIGHTS_PATH,
  INSIGHTS_PROGRESS_PATH,
  PLANS_PATH,
  SERIES_VOCABULARY_PATH,
  SETTINGS_PATH,
  SETTINGS_STATUS_PATH,
  SETTINGS_VERSIONS_PATH,
  SHOP_PATH,
  STYLE_GUIDE_PATH,
  STYLE_GUIDE_SECTION_PATH,
  TODAY_PATH,
} from "./paths";
import { RouteError } from "./RouteError";
import {
  SettingsRoute,
  SystemStatusRoute,
  VersionsRoute,
} from "./SettingsRoute";
import {
  StyleGuideIndexRoute,
  StyleGuideSectionRoute,
} from "./StyleGuideRoutes";
import { TodayRoute } from "./TodayRoute";
import { BookVocabularyRoute, SeriesVocabularyRoute } from "./VocabularyRoutes";
import { EnglishScope } from "../ui";
import { EnglishScreens } from "./EnglishScreens";

const englishScreens: RouteObject[] = [
  { path: STYLE_GUIDE_PATH, element: <StyleGuideIndexRoute /> },
  {
    path: STYLE_GUIDE_SECTION_PATH,
    element: <StyleGuideSectionRoute />,
  },
  { path: SERIES_VOCABULARY_PATH, element: <SeriesVocabularyRoute /> },
  { path: BOOK_VOCABULARY_PATH, element: <BookVocabularyRoute /> },
  { path: CALENDAR_PATH, element: <CalendarRoute /> },
  { path: PLANS_PATH, element: <PlansRoute /> },
  { path: FORMER_PLANS_PATH, element: <FormerPlansRoute /> },
  { path: CHARACTER_PATH, element: <CharacterRoute /> },
  { path: ACHIEVEMENTS_PATH, element: <AchievementsRoute /> },
  { path: SHOP_PATH, element: <ShopPage /> },
  { path: FILES_PATH, element: <FilesRoute /> },
  { path: FILES_FOLDER_PATH, element: <FilesRoute /> },
];

export const appRoutes: RouteObject[] = [
  {
    path: GUIDED_ROUTINE_PATH,
    element: (
      <EnglishScope>
        <GuidedRoute />
      </EnglishScope>
    ),
    errorElement: <RouteError />,
  },
  {
    path: TODAY_PATH,
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, element: <TodayRoute /> },
          { path: INSIGHTS_PATH, element: <InsightsRoute /> },
          { path: INSIGHTS_ALL_SERIES_PATH, element: <AllSeriesRoute /> },
          { path: INSIGHTS_MY_CHARTS_PATH, element: <MyChartsRoute /> },
          { path: INSIGHTS_DRIVERS_PATH, element: <DriversRoute /> },
          { path: INSIGHTS_BEST_DAYS_PATH, element: <BestDaysRoute /> },
          { path: INSIGHTS_AFTERMATH_PATH, element: <AftermathRoute /> },
          { path: INSIGHTS_PROGRESS_PATH, element: <ProgressRoute /> },
          { path: SETTINGS_PATH, element: <SettingsRoute /> },
          { path: SETTINGS_VERSIONS_PATH, element: <VersionsRoute /> },
          { path: SETTINGS_STATUS_PATH, element: <SystemStatusRoute /> },
          { path: AREA_PATH, element: <AreaRoute /> },
          { element: <EnglishScreens />, children: englishScreens },
          { path: "*", element: <NotFoundRoute /> },
        ],
      },
    ],
  },
];
