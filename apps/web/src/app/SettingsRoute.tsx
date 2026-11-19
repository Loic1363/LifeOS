import type { ReactElement } from "react";
import { useOpenGoals } from "../features/goals/GoalsPanelProvider";
import { useOpenProfile } from "../features/profile/ProfilePanelProvider";
import { SettingsPage } from "../features/settings/SettingsPage";

export function SettingsRoute(): ReactElement {
  return (
    <SettingsPage
      onEditGoals={useOpenGoals()}
      onEditProfile={useOpenProfile()}
    />
  );
}
