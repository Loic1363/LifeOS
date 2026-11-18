import type { ReactElement } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  type AchievementFilters,
  DEFAULT_FILTERS,
  isAchievementSort,
  isAchievementStatus,
  isCategoryFilter,
} from "../features/milestones/achievements-view";
import { AchievementsPage } from "../features/milestones/AchievementsPage";
import { CharacterPage } from "../features/milestones/CharacterPage";
import {
  ACHIEVEMENTS_PATH,
  ACHIEVEMENT_CATEGORY_PARAMETER,
  ACHIEVEMENT_PARAMETER,
  ACHIEVEMENT_SORT_PARAMETER,
  ACHIEVEMENT_STATUS_PARAMETER,
} from "./paths";

export function achievementFiltersOf(
  parameters: URLSearchParams,
): AchievementFilters {
  const category = parameters.get(ACHIEVEMENT_CATEGORY_PARAMETER);
  const status = parameters.get(ACHIEVEMENT_STATUS_PARAMETER);
  const sort = parameters.get(ACHIEVEMENT_SORT_PARAMETER);
  return {
    category: isCategoryFilter(category) ? category : DEFAULT_FILTERS.category,
    status: isAchievementStatus(status) ? status : DEFAULT_FILTERS.status,
    sort: isAchievementSort(sort) ? sort : DEFAULT_FILTERS.sort,
  };
}

function withParameter(
  parameters: URLSearchParams,
  name: string,
  value: string | null,
  fallback: string | null,
): URLSearchParams {
  const changed = new URLSearchParams(parameters);
  if (value === null || value === fallback) {
    changed.delete(name);
  } else {
    changed.set(name, value);
  }
  return changed;
}

export function achievementParametersWith(
  parameters: URLSearchParams,
  filters: AchievementFilters,
): URLSearchParams {
  return [
    [
      ACHIEVEMENT_CATEGORY_PARAMETER,
      filters.category,
      DEFAULT_FILTERS.category,
    ] as const,
    [
      ACHIEVEMENT_STATUS_PARAMETER,
      filters.status,
      DEFAULT_FILTERS.status,
    ] as const,
    [ACHIEVEMENT_SORT_PARAMETER, filters.sort, DEFAULT_FILTERS.sort] as const,
  ].reduce(
    (changed, [name, value, fallback]) =>
      withParameter(changed, name, value, fallback),
    parameters,
  );
}

export function CharacterRoute(): ReactElement {
  const navigate = useNavigate();
  return (
    <CharacterPage
      onOpenAchievements={() => {
        void navigate(ACHIEVEMENTS_PATH);
      }}
    />
  );
}

export function AchievementsRoute(): ReactElement {
  const [parameters, setParameters] = useSearchParams();
  return (
    <AchievementsPage
      filters={achievementFiltersOf(parameters)}
      openId={parameters.get(ACHIEVEMENT_PARAMETER)}
      onFilters={(filters) => {
        setParameters(achievementParametersWith(parameters, filters), {
          replace: true,
        });
      }}
      onOpen={(achievementId) => {
        setParameters(
          withParameter(parameters, ACHIEVEMENT_PARAMETER, achievementId, null),
        );
      }}
    />
  );
}
