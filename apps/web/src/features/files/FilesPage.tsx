import type { ReactElement } from "react";
import { useFilesLock } from "../../data";
import { Button, StatePanel, useNarrowViewport } from "../../ui";
import { FilesBrowser, type NavigateOptions } from "./FilesBrowser";
import type { FilesLocation } from "./files-location";
import { FILES_NOT_SET_UP } from "./files-messages";
import styles from "./files.module.css";
import { FilesLockScreen } from "./FilesLockScreen";

export interface FilesPageProps {
  location: FilesLocation;
  hrefOf: (location: FilesLocation) => string;
  onNavigate: (location: FilesLocation, options?: NavigateOptions) => void;
  onOpenSettings: () => void;
}

export function FilesPage({
  location,
  hrefOf,
  onNavigate,
  onOpenSettings,
}: FilesPageProps): ReactElement {
  const lock = useFilesLock();
  const narrow = useNarrowViewport();
  const status = lock.data;
  const framed = (content: ReactElement): ReactElement =>
    narrow ? content : <div className={styles["pageFrame"]}>{content}</div>;

  if (status === undefined) {
    return framed(
      lock.isError ? (
        <StatePanel
          title="Files can't be opened"
          message="The server did not answer. Try again in a moment."
          actions={
            <Button
              onClick={() => {
                void lock.refetch();
              }}
            >
              Try again
            </Button>
          }
        />
      ) : (
        <p className={styles["quietNote"]}>Loading…</p>
      ),
    );
  }
  if (!status.configured) {
    return framed(
      <StatePanel
        title={FILES_NOT_SET_UP}
        message="Set FILES_ROOT on the server to the folder of the drive, then restart LifeOS."
      />,
    );
  }
  if (!status.passwordSet) {
    return framed(
      <StatePanel
        title="Set a Files password"
        message="Files stay closed until a password protects them. It is set in Settings."
        actions={
          <Button variant="primary" onClick={onOpenSettings}>
            Open Settings
          </Button>
        }
      />,
    );
  }
  if (!status.unlocked) {
    return framed(<FilesLockScreen status={status} />);
  }
  return (
    <FilesBrowser location={location} hrefOf={hrefOf} onNavigate={onNavigate} />
  );
}
