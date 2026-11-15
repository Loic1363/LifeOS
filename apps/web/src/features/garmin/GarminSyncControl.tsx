import type { ReactElement } from "react";
import { useGarminSync } from "../../data";
import { SyncControl, useNarrowViewport } from "../../ui";
import { SYNC_ACTION_LABEL, syncView } from "./sync-view";
import { useNow } from "./use-now";

export function GarminSyncControl(): ReactElement {
  const control = useGarminSync();
  const compact = useNarrowViewport();
  const now = useNow();
  const view = syncView({
    status: control.status.data,
    statusFailed: control.status.isError,
    starting: control.starting,
    startFailed: control.startFailed,
    now,
  });
  return (
    <SyncControl
      state={view.state}
      status={view.status}
      actionLabel={SYNC_ACTION_LABEL}
      compact={compact}
      onSync={control.start}
    />
  );
}
