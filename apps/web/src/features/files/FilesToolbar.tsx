import type { FilesSpace } from "@lifeos/contracts";
import { AddFolderIcon } from "@solar-icons/react/linear/add-folder";
import { LockKeyholeIcon } from "@solar-icons/react/linear/lock-keyhole";
import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { UploadMinimalisticIcon } from "@solar-icons/react/linear/upload-minimalistic";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactElement,
} from "react";
import { formatDriveSpace } from "../../style";
import {
  Breadcrumb,
  Button,
  Icon,
  InlineConfirm,
  SearchField,
  SegmentedControl,
  Switch,
} from "../../ui";
import {
  type FilesLocation,
  folderLocation,
  ROOT_LABEL,
  ROOT_LOCATION,
  trailOf,
  TRASH_LABEL,
} from "./files-location";
import styles from "./files.module.css";
import type { FilesLayout, ViewPreferences } from "./view-preferences";

export interface FilesToolbarProps {
  location: FilesLocation;
  space: FilesSpace | null;
  narrow: boolean;
  preferences: ViewPreferences;
  trashCount: number;
  hrefOf: (location: FilesLocation) => string;
  onNavigate: (location: FilesLocation) => void;
  onSearch: (text: string) => void;
  onPreferences: (preferences: ViewPreferences) => void;
  onNewFolder: () => void;
  onUpload: (files: readonly File[]) => void;
  onEmptyTrash: () => void;
  onLock: () => void;
}

export const SEARCH_PAUSE_MILLISECONDS = 300;

const LAYOUTS: readonly { value: FilesLayout; label: string }[] = [
  { value: "list", label: "List" },
  { value: "grid", label: "Grid" },
];

const TRASH_LOCATION: FilesLocation = { ...ROOT_LOCATION, view: "trash" };

interface SearchBoxProps {
  initialText: string;
  onSearch: (text: string) => void;
}

function SearchBox({ initialText, onSearch }: SearchBoxProps): ReactElement {
  const [text, setText] = useState(initialText);
  const search = useRef(onSearch);
  const sent = useRef(initialText.trim());

  useEffect(() => {
    search.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    const wanted = text.trim();
    if (wanted === sent.current) {
      return;
    }
    const pause = setTimeout(() => {
      sent.current = wanted;
      search.current(wanted);
    }, SEARCH_PAUSE_MILLISECONDS);
    return () => {
      clearTimeout(pause);
    };
  }, [text]);

  return (
    <SearchField
      value={text}
      label="Search this folder"
      placeholder="Search this folder and below…"
      onChange={setText}
    />
  );
}

interface UploadButtonProps {
  onUpload: (files: readonly File[]) => void;
}

function UploadButton({ onUpload }: UploadButtonProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  const pick = (event: ChangeEvent<HTMLInputElement>): void => {
    onUpload([...(event.target.files ?? [])]);
    event.target.value = "";
  };
  return (
    <>
      <input
        ref={input}
        className={styles["visuallyHidden"]}
        type="file"
        multiple
        tabIndex={-1}
        aria-label="Files to upload"
        onChange={pick}
      />
      <Button
        variant="primary"
        icon={<Icon glyph={UploadMinimalisticIcon} />}
        onClick={() => {
          input.current?.click();
        }}
      >
        Upload
      </Button>
    </>
  );
}

export function FilesToolbar({
  location,
  space,
  narrow,
  preferences,
  trashCount,
  hrefOf,
  onNavigate,
  onSearch,
  onPreferences,
  onNewFolder,
  onUpload,
  onEmptyTrash,
  onLock,
}: FilesToolbarProps): ReactElement {
  const inTrash = location.view === "trash";
  const steps = inTrash
    ? [
        { label: ROOT_LABEL, location: ROOT_LOCATION },
        { label: TRASH_LABEL, location: TRASH_LOCATION },
      ]
    : trailOf(location.path).map((step) => ({
        label: step.label,
        location: folderLocation(step.path),
      }));
  return (
    <header className={styles["header"]}>
      <div className={styles["headerRow"]}>
        <h1 className={styles["visuallyHidden"]}>Files</h1>
        <Breadcrumb
          label="Folders"
          items={steps.map((step) => ({
            label: step.label,
            href: hrefOf(step.location),
          }))}
          onFollow={(_, index) => {
            onNavigate(steps[index]?.location ?? ROOT_LOCATION);
          }}
        />
        {space !== null && (
          <p className={styles["space"]}>
            {formatDriveSpace(space.freeBytes, space.totalBytes)}
          </p>
        )}
      </div>
      <div className={styles["toolbar"]}>
        {!inTrash && (
          <>
            <SearchBox
              key={location.path}
              initialText={location.query}
              onSearch={onSearch}
            />
            {!narrow && (
              <SegmentedControl
                options={LAYOUTS}
                value={preferences.layout}
                label="View"
                onChange={(layout) => {
                  onPreferences({ ...preferences, layout });
                }}
              />
            )}
            <span className={styles["hiddenSwitch"]}>
              <Switch
                label="Show hidden"
                checked={preferences.showHidden}
                onChange={(showHidden) => {
                  onPreferences({ ...preferences, showHidden });
                }}
              />
            </span>
          </>
        )}
        <span className={styles["toolbarEnd"]}>
          {inTrash ? (
            trashCount > 0 && (
              <InlineConfirm
                action="Empty trash"
                question="Delete everything in the trash for good?"
                confirm="Empty trash"
                onConfirm={onEmptyTrash}
              />
            )
          ) : (
            <>
              <Button
                icon={<Icon glyph={TrashBinTrashIcon} />}
                onClick={() => {
                  onNavigate(TRASH_LOCATION);
                }}
              >
                Trash
              </Button>
              <Button
                icon={<Icon glyph={AddFolderIcon} />}
                onClick={onNewFolder}
              >
                New folder
              </Button>
              <UploadButton onUpload={onUpload} />
            </>
          )}
          <Button icon={<Icon glyph={LockKeyholeIcon} />} onClick={onLock}>
            Lock now
          </Button>
        </span>
      </div>
    </header>
  );
}
