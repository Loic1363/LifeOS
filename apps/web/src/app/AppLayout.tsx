import { BellIcon } from "@solar-icons/react/linear/bell";
import { QuestionCircleIcon } from "@solar-icons/react/linear/question-circle";
import { useState, type ReactElement } from "react";
import { Outlet, useLocation, useMatch } from "react-router";
import { useServerReachability } from "../data";
import { CalendarPanelProvider } from "../features/calendar/CalendarPanelProvider";
import { ServerUnreachablePage } from "../features/errors/ServerUnreachablePage";
import { GarminKeyBanner } from "../features/garmin/GarminKeyBanner";
import { GarminSyncControl } from "../features/garmin/GarminSyncControl";
import { GoalsPanelProvider } from "../features/goals/GoalsPanelProvider";
import { RewardsProvider } from "../features/rewards/RewardsProvider";
import { AppShell, Icon, IconButton, SearchField, UserChip } from "../ui";
import { AppSidebar } from "./AppSidebar";
import { CALENDAR_PATH } from "./paths";

const USER_NAME = "Loïc";

function TopBarSearch(): ReactElement {
  const [query, setQuery] = useState("");
  return (
    <SearchField
      value={query}
      label="Search"
      placeholder="Search anything…"
      onChange={setQuery}
    />
  );
}

function TopBarActions(): ReactElement {
  return (
    <>
      <GarminSyncControl />
      <IconButton icon={<Icon glyph={QuestionCircleIcon} />} label="Help" />
      <IconButton icon={<Icon glyph={BellIcon} />} label="Notifications" />
      <UserChip name={USER_NAME} />
    </>
  );
}

export function AppLayout(): ReactElement {
  const server = useServerReachability();
  const onCalendar = useMatch(CALENDAR_PATH) !== null;
  const { pathname } = useLocation();
  return (
    <GoalsPanelProvider>
      <CalendarPanelProvider>
        <RewardsProvider pageKey={pathname}>
          <AppShell
            sidebar={<AppSidebar />}
            bleed={onCalendar && !server.unreachable}
            topBarStart={<TopBarSearch />}
            topBarEnd={<TopBarActions />}
          >
            {server.unreachable ? (
              <ServerUnreachablePage onRetry={server.retry} />
            ) : (
              <>
                <GarminKeyBanner />
                <Outlet />
              </>
            )}
          </AppShell>
        </RewardsProvider>
      </CalendarPanelProvider>
    </GoalsPanelProvider>
  );
}
