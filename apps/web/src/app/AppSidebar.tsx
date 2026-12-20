import { ChartIcon } from "@solar-icons/react/linear/chart";
import { ChecklistMinimalisticIcon } from "@solar-icons/react/linear/checklist-minimalistic";
import { FolderIcon } from "@solar-icons/react/linear/folder";
import { HomeIcon } from "@solar-icons/react/linear/home";
import { MedalRibbonIcon } from "@solar-icons/react/linear/medal-ribbon";
import { PaletteIcon } from "@solar-icons/react/linear/palette";
import { SettingsIcon } from "@solar-icons/react/linear/settings";
import { Shop2Icon } from "@solar-icons/react/linear/shop-2";
import { UserIcon } from "@solar-icons/react/linear/user";
import {
  useState,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  useLinkClickHandler,
  useLocation,
  useMatch,
  useNavigate,
} from "react-router";
import { CalendarSidebarSection } from "../features/calendar/CalendarSidebarSection";
import { areaNames, type AreaName } from "../style";
import {
  AreaMarker,
  Brand,
  Icon,
  isPlainClick,
  Sidebar,
  SidebarAddItem,
  SidebarItem,
  SidebarPage,
  SidebarSection,
  usePageNavigation,
  useWording,
} from "../ui";
import {
  ACHIEVEMENTS_PATH,
  AREA_PATH,
  areaNamed,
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
  onOpenPages?: (() => void) | undefined;
}

const FIRST_LOCATION_KEY = "default";

function leadsTo(to: string, pathname: string): boolean {
  return (
    pathname === to || (to !== TODAY_PATH && pathname.startsWith(`${to}/`))
  );
}

function SidebarLink({
  to,
  icon,
  label,
  onOpenPages,
}: SidebarLinkProps): ReactElement {
  const { pathname } = useLocation();
  const follow = useLinkClickHandler<HTMLElement>(to);
  const openPages = (event: MouseEvent<HTMLElement>): void => {
    if (onOpenPages !== undefined && isPlainClick(event)) {
      event.preventDefault();
      onOpenPages();
    }
  };
  return (
    <SidebarItem
      icon={icon}
      label={label}
      href={to}
      active={leadsTo(to, pathname)}
      leadsToPages={onOpenPages !== undefined}
      onClick={onOpenPages === undefined ? follow : openPages}
    />
  );
}

function HomeBrand(): ReactElement {
  const follow = useLinkClickHandler<HTMLElement>(TODAY_PATH);
  return <Brand name="LifeOS" href={TODAY_PATH} onClick={follow} />;
}

interface DrillDown {
  readonly area: AreaName | null;
  readonly page: ReactNode;
  readonly open: boolean;
  readonly reopen: () => void;
}

function useDrillDown(): DrillDown {
  const { areas } = useWording().messages.common;
  const navigate = useNavigate();
  const navigation = usePageNavigation();
  const openArea = areaNamed(useMatch(AREA_PATH)?.params.area);
  const [menuKeptOn, setMenuKeptOn] = useState<AreaName | null>(null);

  if (menuKeptOn !== null && menuKeptOn !== openArea) {
    setMenuKeptOn(null);
  }

  return {
    area: navigation === null ? null : openArea,
    page:
      navigation === null ? undefined : (
        <SidebarPage
          navigation={navigation}
          others={areaNames
            .filter((area) => area !== openArea)
            .map((area) => ({ key: area, label: areas[area], area }))}
          onBack={() => {
            setMenuKeptOn(openArea);
          }}
          onJump={(key) => {
            const chosen = areaNamed(key);
            if (chosen !== null) {
              void navigate(areaPath(chosen));
            }
          }}
        />
      ),
    open: menuKeptOn === null,
    reopen: () => {
      setMenuKeptOn(null);
    },
  };
}

export function AppSidebar(): ReactElement {
  const { common, frame } = useWording().messages;
  const words = frame.sidebar;
  const followCalendar = useLinkClickHandler<HTMLElement>(CALENDAR_PATH);
  const arrivesAtOnce = useLocation().key === FIRST_LOCATION_KEY;
  const drillDown = useDrillDown();

  return (
    <Sidebar
      header={<HomeBrand />}
      page={drillDown.page}
      pageOpen={drillDown.open}
      opensInPlace={arrivesAtOnce}
    >
      <SidebarSection>
        <SidebarLink
          to={TODAY_PATH}
          icon={<Icon glyph={HomeIcon} />}
          label={words.today}
        />
        <SidebarLink
          to={PLANS_PATH}
          icon={<Icon glyph={ChecklistMinimalisticIcon} />}
          label={words.routines}
        />
      </SidebarSection>
      <SidebarSection label={words.areas}>
        {areaNames.map((area) => (
          <SidebarLink
            key={area}
            to={areaPath(area)}
            icon={<AreaMarker area={area} size="md" />}
            label={common.areas[area]}
            onOpenPages={area === drillDown.area ? drillDown.reopen : undefined}
          />
        ))}
        <SidebarAddItem label={words.addArea} />
      </SidebarSection>
      <CalendarSidebarSection href={CALENDAR_PATH} onFollow={followCalendar} />
      <SidebarSection label={words.milestones}>
        <SidebarLink
          to={CHARACTER_PATH}
          icon={<Icon glyph={UserIcon} />}
          label={words.character}
        />
        <SidebarLink
          to={ACHIEVEMENTS_PATH}
          icon={<Icon glyph={MedalRibbonIcon} />}
          label={words.achievements}
        />
        <SidebarLink
          to={SHOP_PATH}
          icon={<Icon glyph={Shop2Icon} />}
          label={words.shop}
        />
      </SidebarSection>
      <SidebarSection label={words.statistics}>
        <SidebarLink
          to={INSIGHTS_PATH}
          icon={<Icon glyph={ChartIcon} />}
          label={words.insights}
        />
      </SidebarSection>
      <SidebarSection label={words.others}>
        <SidebarLink
          to={FILES_PATH}
          icon={<Icon glyph={FolderIcon} />}
          label={words.files}
        />
        <SidebarLink
          to={STYLE_GUIDE_PATH}
          icon={<Icon glyph={PaletteIcon} />}
          label={words.styleGuide}
        />
        <SidebarLink
          to={SETTINGS_PATH}
          icon={<Icon glyph={SettingsIcon} />}
          label={words.settings}
        />
      </SidebarSection>
    </Sidebar>
  );
}
