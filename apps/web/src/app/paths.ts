import { insightsTabPath } from "../features/statistics/insights-tabs";
import { SETTINGS_TAB_PATHS } from "../features/settings/SettingsTabs";
import { areaNames, type AreaName } from "../style";

export const TODAY_PATH = "/";
export const STYLE_GUIDE_PATH = "/style-guide";
export const STYLE_GUIDE_SECTION_PATH = "/style-guide/:section";
export const STYLE_GUIDE_THEME_PARAMETER = "theme";
export const STYLE_GUIDE_COMPARE_PARAMETER = "compare";
export const AREA_PATH = "/areas/:area";
export const AREA_VIEW_PARAMETER = "view";
export const CALENDAR_PATH = "/calendar";
export const PLANS_PATH = "/routines";
export const FORMER_PLANS_PATH = "/plans";
export const PLAN_VIEW_PARAMETER = "view";
export const PLAN_PARAMETER = "plan";
export const PLAN_NEW_VALUE = "new";
export const CHARACTER_PATH = "/milestones/character";
export const ACHIEVEMENTS_PATH = "/milestones/achievements";
export const SHOP_PATH = "/milestones/shop";
export const INSIGHTS_PATH = insightsTabPath("overview");
export const INSIGHTS_ALL_SERIES_PATH = insightsTabPath("allSeries");
export const INSIGHTS_MY_CHARTS_PATH = insightsTabPath("myCharts");
export const INSIGHTS_DRIVERS_PATH = insightsTabPath("drivers");
export const INSIGHTS_BEST_DAYS_PATH = insightsTabPath("bestDays");
export const INSIGHTS_AFTERMATH_PATH = insightsTabPath("aftermath");
export const INSIGHTS_PROGRESS_PATH = insightsTabPath("progress");
export const SETTINGS_PATH = SETTINGS_TAB_PATHS.general;
export const SETTINGS_VERSIONS_PATH = SETTINGS_TAB_PATHS.versions;
export const SETTINGS_STATUS_PATH = SETTINGS_TAB_PATHS.status;
export const SETTINGS_OPERATION_PARAMETER = "operation";
export const FILES_PATH = "/files";
export const FILES_FOLDER_PATH = "/files/*";
export const FILES_VIEW_PARAMETER = "view";
export const FILES_SEARCH_PARAMETER = "q";
export const FILES_PREVIEW_PARAMETER = "preview";
export const FILES_SCOPE_PARAMETER = "scope";
export const FILES_FOLDER_SCOPE = "folder";
export const FILES_TRASH_VIEW = "trash";
export const ACHIEVEMENT_CATEGORY_PARAMETER = "category";
export const ACHIEVEMENT_STATUS_PARAMETER = "status";
export const ACHIEVEMENT_SORT_PARAMETER = "sort";
export const ACHIEVEMENT_PARAMETER = "achievement";
export const SERIES_VOCABULARY_PATH = "/areas/learning/series/:id/vocabulary";
export const BOOK_VOCABULARY_PATH = "/areas/learning/books/:id/vocabulary";
export const GUIDED_ROUTINE_PATH = "/areas/gym/guided/:routineId";
export const VOCABULARY_EPISODE_PARAMETER = "episode";
export const VOCABULARY_WORD_PARAMETER = "word";

export function styleGuideSectionPath(section: string): string {
  return `${STYLE_GUIDE_PATH}/${section}`;
}

export function areaPath(area: AreaName): string {
  return `/areas/${area}`;
}

export function areaViewPath(area: AreaName, view: string | null): string {
  return view === null
    ? areaPath(area)
    : `${areaPath(area)}?${AREA_VIEW_PARAMETER}=${encodeURIComponent(view)}`;
}

export function seriesVocabularyPath(
  seriesId: number,
  episodeId: number | null = null,
): string {
  const page = `${areaPath("learning")}/series/${String(seriesId)}/vocabulary`;
  return episodeId === null
    ? page
    : `${page}?${VOCABULARY_EPISODE_PARAMETER}=${String(episodeId)}`;
}

export function bookVocabularyPath(bookId: number): string {
  return `${areaPath("learning")}/books/${String(bookId)}/vocabulary`;
}

export function guidedRoutinePath(routineId: number): string {
  return `${areaPath("gym")}/guided/${String(routineId)}`;
}

export function areaNamed(name: string | undefined): AreaName | null {
  return areaNames.find((area) => area === name) ?? null;
}

export function operationDetailsPath(operationId: string): string {
  return `${SETTINGS_VERSIONS_PATH}?${SETTINGS_OPERATION_PARAMETER}=${encodeURIComponent(operationId)}`;
}
