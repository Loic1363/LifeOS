import type { RouteObject } from "react-router";
import { ShopPage } from "../features/milestones/ShopPage";
import { StyleGuidePage } from "../features/style-guide/StyleGuidePage";
import { AppLayout } from "./AppLayout";
import { AreaRoute } from "./AreaRoute";
import { CalendarRoute } from "./CalendarRoute";
import { GuidedRoute } from "./GymRoutes";
import { AchievementsRoute, CharacterRoute } from "./MilestonesRoutes";
import { NotFoundRoute } from "./NotFoundRoute";
import {
  ACHIEVEMENTS_PATH,
  AREA_PATH,
  BOOK_VOCABULARY_PATH,
  CALENDAR_PATH,
  CHARACTER_PATH,
  GUIDED_ROUTINE_PATH,
  SERIES_VOCABULARY_PATH,
  SHOP_PATH,
  STYLE_GUIDE_PATH,
  TODAY_PATH,
} from "./paths";
import { RouteError } from "./RouteError";
import { TodayRoute } from "./TodayRoute";
import { BookVocabularyRoute, SeriesVocabularyRoute } from "./VocabularyRoutes";

export const appRoutes: RouteObject[] = [
  {
    path: GUIDED_ROUTINE_PATH,
    element: <GuidedRoute />,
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
          { path: STYLE_GUIDE_PATH, element: <StyleGuidePage /> },
          { path: SERIES_VOCABULARY_PATH, element: <SeriesVocabularyRoute /> },
          { path: BOOK_VOCABULARY_PATH, element: <BookVocabularyRoute /> },
          { path: AREA_PATH, element: <AreaRoute /> },
          { path: CALENDAR_PATH, element: <CalendarRoute /> },
          { path: CHARACTER_PATH, element: <CharacterRoute /> },
          { path: ACHIEVEMENTS_PATH, element: <AchievementsRoute /> },
          { path: SHOP_PATH, element: <ShopPage /> },
          { path: "*", element: <NotFoundRoute /> },
        ],
      },
    ],
  },
];
