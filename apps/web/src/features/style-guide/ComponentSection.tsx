import { AddIcon } from "@solar-icons/react/linear/add";
import { BellIcon } from "@solar-icons/react/linear/bell";
import { CalendarMinimalisticIcon } from "@solar-icons/react/linear/calendar-minimalistic";
import { PaletteIcon } from "@solar-icons/react/linear/palette";
import { QuestionCircleIcon } from "@solar-icons/react/linear/question-circle";
import { SettingsIcon } from "@solar-icons/react/linear/settings";
import { useState, type ReactElement } from "react";
import { areaNames } from "../../style";
import {
  areaLabels,
  AreaMarker,
  Brand,
  Button,
  Icon,
  IconButton,
  LinkButton,
  PillGroup,
  PillSelect,
  SearchField,
  SegmentedControl,
  Sidebar,
  SidebarAddItem,
  SidebarItem,
  SidebarSection,
  SyncControl,
  UserChip,
  type SegmentedOption,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

type Period = "week" | "month" | "year";

const PERIOD_OPTIONS: readonly SegmentedOption<Period>[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

const ignoreClick = (): void => undefined;

function PeriodSwitch(): ReactElement {
  const [period, setPeriod] = useState<Period>("week");
  return (
    <SegmentedControl
      options={PERIOD_OPTIONS}
      value={period}
      label="Period"
      onChange={setPeriod}
    />
  );
}

function SearchSample(): ReactElement {
  const [query, setQuery] = useState("");
  return (
    <SearchField
      value={query}
      label="Sample search"
      placeholder="Search anything…"
      onChange={setQuery}
    />
  );
}

export function ComponentSection(): ReactElement {
  return (
    <GuideSection
      title="Components"
      description="Presentational building blocks. This page itself sits in the AppShell: sidebar, top bar and content area. Below 768 px the sidebar becomes a drawer."
    >
      <GuideGroup label="Button · primary, secondary, disabled">
        <div className={styles["row"]}>
          <Button variant="primary" icon={<Icon glyph={AddIcon} />}>
            New entry
          </Button>
          <Button variant="secondary">Export</Button>
          <Button variant="primary" disabled>
            New entry
          </Button>
          <Button variant="secondary" disabled>
            Export
          </Button>
        </div>
      </GuideGroup>
      <GuideGroup label="LinkButton">
        <div className={styles["row"]}>
          <LinkButton onClick={ignoreClick}>Edit goals</LinkButton>
        </div>
      </GuideGroup>
      <GuideGroup label="IconButton · default, disabled">
        <div className={styles["row"]}>
          <IconButton icon={<Icon glyph={QuestionCircleIcon} />} label="Help" />
          <IconButton icon={<Icon glyph={BellIcon} />} label="Notifications" />
          <IconButton
            icon={<Icon glyph={BellIcon} />}
            label="Notifications unavailable"
            disabled
          />
        </div>
      </GuideGroup>
      <GuideGroup label="PillSelect · single, joined group">
        <div className={styles["row"]}>
          <PillSelect
            icon={<Icon glyph={CalendarMinimalisticIcon} />}
            value="Today"
            label="Day"
            onClick={ignoreClick}
          />
          <PillGroup label="Period">
            <PillSelect
              icon={<Icon glyph={CalendarMinimalisticIcon} />}
              value="This week"
              label="Range"
              onClick={ignoreClick}
            />
            <PillSelect
              value="9 Nov - 15 Nov, 2026"
              label="Dates"
              onClick={ignoreClick}
            />
          </PillGroup>
        </div>
      </GuideGroup>
      <GuideGroup label="SegmentedControl">
        <div className={styles["row"]}>
          <PeriodSwitch />
        </div>
      </GuideGroup>
      <GuideGroup label="SearchField, UserChip">
        <div className={styles["row"]}>
          <SearchSample />
          <UserChip name="Loïc" />
        </div>
      </GuideGroup>
      <GuideGroup label="SyncControl · idle, running, error · compact for narrow screens">
        <div className={styles["row"]}>
          <SyncControl
            state="idle"
            status="Synced 12 min ago"
            actionLabel="Sync Garmin"
            onSync={ignoreClick}
          />
          <SyncControl
            state="running"
            status="Syncing…"
            actionLabel="Sync Garmin"
            onSync={ignoreClick}
          />
          <SyncControl
            state="error"
            status="Sync failed: Garmin key rejected"
            actionLabel="Sync Garmin"
            onSync={ignoreClick}
          />
          <SyncControl
            state="idle"
            status="Synced 12 min ago"
            actionLabel="Sync Garmin"
            compact
            onSync={ignoreClick}
          />
          <SyncControl
            state="error"
            status="Sync failed: Garmin unavailable"
            actionLabel="Sync Garmin"
            compact
            onSync={ignoreClick}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Brand">
        <div className={styles["row"]}>
          <Brand name="LifeOS" />
        </div>
      </GuideGroup>
      <GuideGroup label="AreaMarker · small, 10 px">
        <div className={styles["row"]}>
          {areaNames.map((area) => (
            <span key={area} className={styles["glyphSample"]}>
              <AreaMarker area={area} />
              {areaLabels[area]}
            </span>
          ))}
          <span className={styles["glyphSample"]}>
            <AreaMarker area="neutral" />
            Neutral
          </span>
        </div>
      </GuideGroup>
      <GuideGroup label="AreaMarker · medium, 12 px, for sidebar rows and page headers">
        <div className={styles["row"]}>
          {areaNames.map((area) => (
            <span key={area} className={styles["glyphSample"]}>
              <AreaMarker area={area} size="md" />
              {areaLabels[area]}
            </span>
          ))}
          <span className={styles["glyphSample"]}>
            <AreaMarker area="neutral" size="md" />
            Neutral
          </span>
        </div>
      </GuideGroup>
      <GuideGroup label="Sidebar · section label, item, count, active item, add row">
        <div className={styles["sidebarFrame"]}>
          <Sidebar header={<Brand name="LifeOS" />}>
            <SidebarSection label="Areas">
              <SidebarItem
                icon={<AreaMarker area="sleep" size="md" />}
                label="Sleep"
              />
              <SidebarItem
                icon={<AreaMarker area="activity" size="md" />}
                label="Activity"
                count={12}
              />
              <SidebarItem
                icon={<AreaMarker area="body" size="md" />}
                label="Body"
                count={3}
                active
              />
              <SidebarAddItem label="Add area" />
            </SidebarSection>
            <SidebarSection label="Others">
              <SidebarItem
                icon={<Icon glyph={PaletteIcon} />}
                label="Style guide"
              />
              <SidebarItem
                icon={<Icon glyph={SettingsIcon} />}
                label="Settings"
              />
            </SidebarSection>
          </Sidebar>
        </div>
      </GuideGroup>
    </GuideSection>
  );
}
