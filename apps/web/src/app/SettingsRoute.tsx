import type { ReactElement } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useOpenGoals } from "../features/goals/GoalsPanelProvider";
import { useOpenProfile } from "../features/profile/ProfilePanelProvider";
import { SettingsPage } from "../features/settings/SettingsPage";
import {
  SETTINGS_TAB_PATHS,
  type SettingsTabKey,
} from "../features/settings/SettingsTabs";
import { SystemStatusPage } from "../features/updates/SystemStatusPage";
import { VersionsPage } from "../features/updates/VersionsPage";
import { SETTINGS_OPERATION_PARAMETER } from "./paths";

function useTabNavigation(): (key: SettingsTabKey) => void {
  const navigate = useNavigate();
  return (key) => {
    void navigate(SETTINGS_TAB_PATHS[key]);
  };
}

export function SettingsRoute(): ReactElement {
  return (
    <SettingsPage
      onEditGoals={useOpenGoals()}
      onEditProfile={useOpenProfile()}
      onTab={useTabNavigation()}
    />
  );
}

export function VersionsRoute(): ReactElement {
  const [parameters, setParameters] = useSearchParams();
  return (
    <VersionsPage
      selectedOperation={parameters.get(SETTINGS_OPERATION_PARAMETER)}
      onSelectOperation={(id) => {
        setParameters(
          (current) => {
            const next = new URLSearchParams(current);
            if (id === null) {
              next.delete(SETTINGS_OPERATION_PARAMETER);
            } else {
              next.set(SETTINGS_OPERATION_PARAMETER, id);
            }
            return next;
          },
          { replace: id === null },
        );
      }}
      onTab={useTabNavigation()}
    />
  );
}

export function SystemStatusRoute(): ReactElement {
  return <SystemStatusPage onTab={useTabNavigation()} />;
}
