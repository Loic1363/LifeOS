import type { RouteObject } from "react-router";
import { CharacterPage } from "../features/milestones/CharacterPage";
import { StyleGuidePage } from "../features/style-guide/StyleGuidePage";
import { AppLayout } from "./AppLayout";
import { AreaRoute } from "./AreaRoute";
import { CalendarRoute } from "./CalendarRoute";
import { GuidedRoute } from "./GymRoutes";
import { NotFoundRoute } from "./NotFoundRoute";
import {
  AREA_PATH,
  BOOK_VOCABULARY_PATH,
  CALENDAR_PATH,
  CHARACTER_PATH,
  GUIDED_ROUTINE_PATH,
  SERIES_VOCABULARY_PATH,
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
          { path: CHARACTER_PATH, element: <CharacterPage /> },
          { path: "*", element: <NotFoundRoute /> },
        ],
      },
    ],
  },
];
