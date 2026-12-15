import { ChartIcon } from "@solar-icons/react/linear/chart";
import { ChecklistMinimalisticIcon } from "@solar-icons/react/linear/checklist-minimalistic";
import { FolderIcon } from "@solar-icons/react/linear/folder";
import { HomeIcon } from "@solar-icons/react/linear/home";
import { MedalRibbonIcon } from "@solar-icons/react/linear/medal-ribbon";
import { PaletteIcon } from "@solar-icons/react/linear/palette";
import { SettingsIcon } from "@solar-icons/react/linear/settings";
import { Shop2Icon } from "@solar-icons/react/linear/shop-2";
import { UserIcon } from "@solar-icons/react/linear/user";
import type { ReactElement, ReactNode } from "react";
import { useLinkClickHandler, useLocation } from "react-router";
import { CalendarSidebarSection } from "../features/calendar/CalendarSidebarSection";
import { areaNames } from "../style";
import {
  areaLabels,
  AreaMarker,
  Brand,
  Icon,
  Sidebar,
  SidebarAddItem,
  SidebarItem,
  SidebarSection,
} from "../ui";
import {
  ACHIEVEMENTS_PATH,
  areaPath,
  CALENDAR_PATH,
  CHARACTER_PATH,
  FILES_PATH,
  INSIGHTS_PATH,
  PLANS_PATH,
  SETTINGS_PATH,
  SHOP_PATH,
  STYLE_GUIDE_PATH,
  TODAY_PATH,
} from "./paths";

interface SidebarLinkProps {
  to: string;
  icon: ReactNode;
  label: string;
}

function leadsTo(to: string, pathname: string): boolean {
  return (
    pathname === to || (to !== TODAY_PATH && pathname.startsWith(`${to}/`))
  );
}

function SidebarLink({ to, icon, label }: SidebarLinkProps): ReactElement {
  const { pathname } = useLocation();
  const follow = useLinkClickHandler<HTMLElement>(to);
  return (
    <SidebarItem
      icon={icon}
      label={label}
      href={to}
      active={leadsTo(to, pathname)}
      onClick={follow}
    />
  );
}

function HomeBrand(): ReactElement {
  const follow = useLinkClickHandler<HTMLElement>(TODAY_PATH);
  return <Brand name="LifeOS" href={TODAY_PATH} onClick={follow} />;
}

export function AppSidebar(): ReactElement {
  const followCalendar = useLinkClickHandler<HTMLElement>(CALENDAR_PATH);

  return (
    <Sidebar header={<HomeBrand />}>
      <SidebarSection>
        <SidebarLink
          to={TODAY_PATH}
          icon={<Icon glyph={HomeIcon} />}
          label="Today"
        />
        <SidebarLink
          to={PLANS_PATH}
          icon={<Icon glyph={ChecklistMinimalisticIcon} />}
          label="Routines"
        />
      </SidebarSection>
      <SidebarSection label="Areas">
        {areaNames.map((area) => (
          <SidebarLink
            key={area}
            to={areaPath(area)}
            icon={<AreaMarker area={area} size="md" />}
            label={areaLabels[area]}
          />
        ))}
        <SidebarAddItem label="Add area" />
      </SidebarSection>
      <CalendarSidebarSection href={CALENDAR_PATH} onFollow={followCalendar} />
      <SidebarSection label="Milestones">
        <SidebarLink
          to={CHARACTER_PATH}
          icon={<Icon glyph={UserIcon} />}
          label="Character"
        />
        <SidebarLink
          to={ACHIEVEMENTS_PATH}
          icon={<Icon glyph={MedalRibbonIcon} />}
          label="Achievements"
        />
        <SidebarLink
          to={SHOP_PATH}
          icon={<Icon glyph={Shop2Icon} />}
          label="Shop"
        />
      </SidebarSection>
      <SidebarSection label="Statistics">
        <SidebarLink
          to={INSIGHTS_PATH}
          icon={<Icon glyph={ChartIcon} />}
          label="Insights"
        />
      </SidebarSection>
      <SidebarSection label="Others">
        <SidebarLink
          to={FILES_PATH}
          icon={<Icon glyph={FolderIcon} />}
          label="Files"
        />
        <SidebarLink
          to={STYLE_GUIDE_PATH}
          icon={<Icon glyph={PaletteIcon} />}
          label="Style guide"
        />
        <SidebarLink
          to={SETTINGS_PATH}
          icon={<Icon glyph={SettingsIcon} />}
          label="Settings"
        />
      </SidebarSection>
    </Sidebar>
  );
}
