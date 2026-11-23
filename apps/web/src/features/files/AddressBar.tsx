import { ArrowLeftIcon } from "@solar-icons/react/linear/arrow-left";
import { ArrowRightIcon } from "@solar-icons/react/linear/arrow-right";
import { ArrowUpIcon } from "@solar-icons/react/linear/arrow-up";
import type { ReactElement } from "react";
import {
  Icon,
  IconButton,
  PathBar,
  SegmentedControl,
  type SegmentedOption,
} from "../../ui";
import {
  type FilesLocation,
  folderLocation,
  isSearching,
  ROOT_LABEL,
  ROOT_LOCATION,
  type SearchScope,
  trailOf,
  TRASH_LABEL,
  TRASH_LOCATION,
} from "./files-location";
import styles from "./files.module.css";
import { SearchBox } from "./SearchBox";

export interface AddressBarProps {
  location: FilesLocation;
  canGoBack: boolean;
  canGoForward: boolean;
  canGoUp: boolean;
  pathEditing: boolean;
  pathError: string | null;
  hrefOf: (location: FilesLocation) => string;
  onBack: () => void;
  onForward: () => void;
  onUp: () => void;
  onNavigate: (location: FilesLocation) => void;
  onEditPath: () => void;
  onSubmitPath: (typed: string) => void;
  onCancelPath: () => void;
  onSearch: (text: string) => void;
  onScope: (scope: SearchScope) => void;
}

export const SCOPE_OPTIONS: readonly SegmentedOption<SearchScope>[] = [
  { value: "drive", label: "Whole drive" },
  { value: "folder", label: "This folder" },
];

export function trailStepsOf(
  location: FilesLocation,
): readonly { label: string; location: FilesLocation }[] {
  return location.view === "trash"
    ? [
        { label: ROOT_LABEL, location: ROOT_LOCATION },
        { label: TRASH_LABEL, location: TRASH_LOCATION },
      ]
    : trailOf(location.path).map((step) => ({
        label: step.label,
        location: folderLocation(step.path),
      }));
}

export function AddressBar({
  location,
  canGoBack,
  canGoForward,
  canGoUp,
  pathEditing,
  pathError,
  hrefOf,
  onBack,
  onForward,
  onUp,
  onNavigate,
  onEditPath,
  onSubmitPath,
  onCancelPath,
  onSearch,
  onScope,
}: AddressBarProps): ReactElement {
  const steps = trailStepsOf(location);
  return (
    <div className={styles["addressBar"]}>
      <span className={styles["historyButtons"]}>
        <IconButton
          icon={<Icon glyph={ArrowLeftIcon} />}
          label="Back"
          disabled={!canGoBack}
          onClick={onBack}
        />
        <IconButton
          icon={<Icon glyph={ArrowRightIcon} />}
          label="Forward"
          disabled={!canGoForward}
          onClick={onForward}
        />
        <IconButton
          icon={<Icon glyph={ArrowUpIcon} />}
          label="Up"
          disabled={!canGoUp}
          onClick={onUp}
        />
      </span>
      <PathBar
        label="Folders"
        items={steps.map((step) => ({
          label: step.label,
          href: hrefOf(step.location),
        }))}
        path={location.view === "trash" ? "" : location.path}
        editing={pathEditing}
        error={pathError}
        onFollow={(_, index) => {
          onNavigate(steps[index]?.location ?? ROOT_LOCATION);
        }}
        onEdit={onEditPath}
        onSubmit={onSubmitPath}
        onCancel={onCancelPath}
      />
      <span className={styles["addressSearch"]}>
        {isSearching(location) && (
          <SegmentedControl
            options={SCOPE_OPTIONS}
            value={location.scope}
            label="Search in"
            onChange={onScope}
          />
        )}
        <SearchBox
          query={location.query}
          scope={location.scope}
          onSearch={onSearch}
        />
      </span>
    </div>
  );
}
