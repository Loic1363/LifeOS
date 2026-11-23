import type { FilesPin } from "@lifeos/contracts";
import { ArrowUpIcon } from "@solar-icons/react/linear/arrow-up";
import { HamburgerMenuIcon } from "@solar-icons/react/linear/hamburger-menu";
import { PinIcon } from "@solar-icons/react/linear/pin";
import type { ReactElement } from "react";
import { Breadcrumb, Icon, IconButton, SegmentedControl } from "../../ui";
import { SCOPE_OPTIONS, trailStepsOf } from "./AddressBar";
import {
  type FilesLocation,
  isSearching,
  ROOT_LOCATION,
  type SearchScope,
} from "./files-location";
import styles from "./files.module.css";
import { QUICK_ACCESS_LABEL } from "./NavigationPane";
import { SearchBox } from "./SearchBox";

export interface PhoneHeaderProps {
  location: FilesLocation;
  pins: readonly FilesPin[];
  canGoUp: boolean;
  hrefOf: (location: FilesLocation) => string;
  onUp: () => void;
  onNavigate: (location: FilesLocation) => void;
  onOpenFolder: (path: string) => void;
  onSearch: (text: string) => void;
  onScope: (scope: SearchScope) => void;
  onMore: () => void;
}

export function PhoneHeader({
  location,
  pins,
  canGoUp,
  hrefOf,
  onUp,
  onNavigate,
  onOpenFolder,
  onSearch,
  onScope,
  onMore,
}: PhoneHeaderProps): ReactElement {
  const steps = trailStepsOf(location);
  const currentFolder =
    location.view === "folder" && !isSearching(location) ? location.path : null;
  return (
    <header className={styles["phoneHeader"]}>
      <div className={styles["phoneRow"]}>
        <IconButton
          icon={<Icon glyph={ArrowUpIcon} />}
          label="Up"
          disabled={!canGoUp}
          onClick={onUp}
        />
        <Breadcrumb
          label="Folders"
          items={steps.map((step) => ({
            label: step.label,
            href: hrefOf(step.location),
          }))}
          size="md"
          onFollow={(_, index) => {
            onNavigate(steps[index]?.location ?? ROOT_LOCATION);
          }}
        />
      </div>
      <div className={styles["phoneRow"]}>
        <SearchBox
          query={location.query}
          scope={location.scope}
          onSearch={onSearch}
        />
        <IconButton
          icon={<Icon glyph={HamburgerMenuIcon} />}
          label="More actions"
          onClick={onMore}
        />
      </div>
      {isSearching(location) && (
        <SegmentedControl
          options={SCOPE_OPTIONS}
          value={location.scope}
          label="Search in"
          stretch
          onChange={onScope}
        />
      )}
      {pins.length > 0 && (
        <ul className={styles["chipRow"]} aria-label={QUICK_ACCESS_LABEL}>
          {pins.map((pin) => (
            <li key={pin.id} className={styles["chipItem"]}>
              <button
                type="button"
                className={styles["chip"]}
                aria-current={pin.path === currentFolder ? "page" : undefined}
                onClick={() => {
                  onOpenFolder(pin.path);
                }}
              >
                <Icon glyph={PinIcon} size="sm" />
                <span className={styles["chipLabel"]}>{pin.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
