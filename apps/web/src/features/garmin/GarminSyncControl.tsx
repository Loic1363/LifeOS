import type { ReactElement } from "react";
import { useGarminSync } from "../../data";
import { SyncControl, useNarrowViewport, useWording } from "../../ui";
import { syncView } from "./sync-view";
import { useNow } from "./use-now";

export function GarminSyncControl(): ReactElement {
  const control = useGarminSync();
  const compact = useNarrowViewport();
  const now = useNow();
  const wording = useWording();
  const view = syncView(
    {
      status: control.status.data,
      statusFailed: control.status.isError,
      starting: control.starting,
      startFailed: control.startFailed,
      now,
    },
    wording,
  );
  return (
    <SyncControl
      state={view.state}
      status={view.status}
      actionLabel={wording.messages.garmin.syncAction}
      compact={compact}
      onSync={control.start}
    />
  );
}
