import { BellIcon } from "@solar-icons/react/linear/bell";
import { QuestionCircleIcon } from "@solar-icons/react/linear/question-circle";
import { useState, type ReactElement } from "react";
import { Outlet, useLocation, useMatch, useNavigate } from "react-router";
import { useServerReachability } from "../data";
import {
  ActivityArea,
  BodyArea,
  DrinksArea,
  HeartArea,
  SleepArea,
  SocialArea,
} from "../features/areas/styled-areas";
import { CalendarPanelProvider } from "../features/calendar/CalendarPanelProvider";
import { ServerUnreachablePage } from "../features/errors/ServerUnreachablePage";
import { GarminKeyBanner } from "../features/garmin/GarminKeyBanner";
import { GarminSyncControl } from "../features/garmin/GarminSyncControl";
import { GoalsPanelProvider } from "../features/goals/GoalsPanelProvider";
import { useStyleChoice } from "../features/settings/StyleChoiceProvider";
import { ProfilePanelProvider } from "../features/profile/ProfilePanelProvider";
import { RewardsProvider } from "../features/rewards/RewardsProvider";
import {
  UpdatesProvider,
  useUpdatesWatching,
} from "../features/updates/UpdatesProvider";
import {
  AppShell,
  Icon,
  IconButton,
  PageNavigationProvider,
  SearchField,
  useIsOverridden,
  useNarrowViewport,
  useWording,
} from "../ui";
import { AccountMenu } from "./AccountMenu";
import { AppSidebar } from "./AppSidebar";
import {
  AREA_PATH,
  areaNamed,
  CALENDAR_PATH,
  FILES_FOLDER_PATH,
  operationDetailsPath,
} from "./paths";

function TopBarSearch(): ReactElement {
  const words = useWording().messages.frame;
  const [query, setQuery] = useState("");
  return (
    <SearchField
      value={query}
      label={words.search}
      placeholder={words.searchPlaceholder}
      onChange={setQuery}
    />
  );
}

function TopBarActions(): ReactElement {
  const words = useWording().messages.frame;
  return (
    <>
      <GarminSyncControl />
      <IconButton
        icon={<Icon glyph={QuestionCircleIcon} />}
        label={words.help}
      />
      <IconButton
        icon={<Icon glyph={BellIcon} />}
        label={words.notifications}
      />
      <AccountMenu />
    </>
  );
}

function useOnWindowedArea(): boolean {
  const area = areaNamed(useMatch(AREA_PATH)?.params.area);
  const drinksInWindow = useIsOverridden(DrinksArea);
  const sleepInWindow = useIsOverridden(SleepArea);
  const socialInWindow = useIsOverridden(SocialArea);
  const activityInWindow = useIsOverridden(ActivityArea);
  const heartInWindow = useIsOverridden(HeartArea);
  const bodyInWindow = useIsOverridden(BodyArea);
  return (
    (area === "drinks" && drinksInWindow) ||
    (area === "sleep" && sleepInWindow) ||
    (area === "social" && socialInWindow) ||
    (area === "activity" && activityInWindow) ||
    (area === "heart" && heartInWindow) ||
    (area === "body" && bodyInWindow)
  );
}

function LayoutContent(): ReactElement {
  const server = useServerReachability();
  const { interfaceStyle } = useStyleChoice();
  const updating = useUpdatesWatching();
  const onCalendar = useMatch(CALENDAR_PATH) !== null;
  const onFiles = useMatch(FILES_FOLDER_PATH) !== null;
  const onWindow = useOnWindowedArea();
  const narrow = useNarrowViewport();
  const fillsThePage = onCalendar || onWindow || (onFiles && !narrow);
  const unreachable = server.unreachable && !updating;
  return (
    <AppShell
      sidebar={<AppSidebar />}
      bleed={fillsThePage && !unreachable}
      continuousTopBar={interfaceStyle.continuousTopBar === true}
      hidesSidebarScrollbar={interfaceStyle.hidesSidebarScrollbar === true}
      topBarStart={<TopBarSearch />}
      topBarEnd={<TopBarActions />}
    >
      {unreachable ? (
        <ServerUnreachablePage onRetry={server.retry} />
      ) : (
        <>
          <GarminKeyBanner />
          <Outlet />
        </>
      )}
    </AppShell>
  );
}

export function AppLayout(): ReactElement {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <GoalsPanelProvider>
      <ProfilePanelProvider>
        <CalendarPanelProvider>
          <RewardsProvider pageKey={pathname}>
            <UpdatesProvider
              onOpenDetails={(operationId) => {
                void navigate(operationDetailsPath(operationId));
              }}
            >
              <PageNavigationProvider>
                <LayoutContent />
              </PageNavigationProvider>
            </UpdatesProvider>
          </RewardsProvider>
        </CalendarPanelProvider>
      </ProfilePanelProvider>
    </GoalsPanelProvider>
  );
}
