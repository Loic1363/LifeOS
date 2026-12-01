import type { ReactElement } from "react";
import { useNavigate } from "react-router";
import { useProfile } from "../data";
import { useOpenProfile } from "../features/profile/ProfilePanelProvider";
import { useAppearanceChoosers } from "../features/settings/appearance-choosers";
import { UserMenu } from "../ui";
import { SETTINGS_PATH } from "./paths";

export function AccountMenu(): ReactElement {
  const profile = useProfile().data;
  const choosers = useAppearanceChoosers();
  const openProfile = useOpenProfile();
  const navigate = useNavigate();
  return (
    <UserMenu
      name={profile?.displayName ?? ""}
      photoUrl={profile?.photoUrl ?? null}
      choosers={[choosers.theme, choosers.style]}
      onEditProfile={openProfile}
      onOpenSettings={() => {
        void navigate(SETTINGS_PATH);
      }}
    />
  );
}
