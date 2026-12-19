import type { ReactElement } from "react";
import { SectionTabs, useWording } from "../../ui";

export type SettingsTabKey = "general" | "versions" | "status";

export const SETTINGS_TAB_PATHS: Readonly<Record<SettingsTabKey, string>> = {
  general: "/settings",
  versions: "/settings/versions",
  status: "/settings/status",
};

const TAB_KEYS = ["general", "versions", "status"] as const;

export function isSettingsTab(key: string): key is SettingsTabKey {
  return TAB_KEYS.some((tab) => tab === key);
}

export interface SettingsTabsProps {
  current: SettingsTabKey;
  onTab: (key: SettingsTabKey) => void;
}

export function SettingsTabs({
  current,
  onTab,
}: SettingsTabsProps): ReactElement {
  const words = useWording().messages.settings;
  return (
    <SectionTabs
      label={words.title}
      tabs={TAB_KEYS.map((key) => ({
        key,
        label: words.tabs[key],
        href: SETTINGS_TAB_PATHS[key],
      }))}
      current={current}
      onFollow={(key) => {
        if (isSettingsTab(key)) {
          onTab(key);
        }
      }}
    />
  );
}
