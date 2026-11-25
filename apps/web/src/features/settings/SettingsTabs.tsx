import type { ReactElement } from "react";
import { SectionTabs } from "../../ui";

export type SettingsTabKey = "general" | "versions" | "status";

export const SETTINGS_TAB_PATHS: Readonly<Record<SettingsTabKey, string>> = {
  general: "/settings",
  versions: "/settings/versions",
  status: "/settings/status",
};

const TABS = [
  { key: "general", label: "General", href: SETTINGS_TAB_PATHS.general },
  { key: "versions", label: "Versions", href: SETTINGS_TAB_PATHS.versions },
  { key: "status", label: "System status", href: SETTINGS_TAB_PATHS.status },
] as const;

export function isSettingsTab(key: string): key is SettingsTabKey {
  return TABS.some((tab) => tab.key === key);
}

export interface SettingsTabsProps {
  current: SettingsTabKey;
  onTab: (key: SettingsTabKey) => void;
}

export function SettingsTabs({
  current,
  onTab,
}: SettingsTabsProps): ReactElement {
  return (
    <SectionTabs
      label="Settings"
      tabs={TABS}
      current={current}
      onFollow={(key) => {
        if (isSettingsTab(key)) {
          onTab(key);
        }
      }}
    />
  );
}
