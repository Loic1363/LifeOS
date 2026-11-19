import type { ReactElement } from "react";
import { useNavigate } from "react-router";
import { useProfile } from "../data";
import { useOpenProfile } from "../features/profile/ProfilePanelProvider";
import { useThemeChoice } from "../features/settings/ThemeChoiceProvider";
import { UserMenu } from "../ui";
import { SETTINGS_PATH } from "./paths";

export function AccountMenu(): ReactElement {
  const profile = useProfile().data;
  const { theme, themes, choose } = useThemeChoice();
  const openProfile = useOpenProfile();
  const navigate = useNavigate();
  return (
    <UserMenu
      name={profile?.displayName ?? ""}
      photoUrl={profile?.photoUrl ?? null}
      themes={themes}
      themeId={theme.id}
      onEditProfile={openProfile}
      onOpenSettings={() => {
        void navigate(SETTINGS_PATH);
      }}
      onChooseTheme={choose}
    />
  );
}
