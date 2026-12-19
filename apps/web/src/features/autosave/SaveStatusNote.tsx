import type { ReactElement } from "react";
import { StatusNote, useWording, type StatusIndicator } from "../../ui";
import type { AutosaveStatus } from "./autosave";

export interface SaveState {
  readonly status: AutosaveStatus;
  readonly canRetry: boolean;
  readonly retry: () => void;
}

export interface SaveStatusNoteProps {
  entry: SaveState;
  indicator?: StatusIndicator;
}

export function SaveStatusNote({
  entry,
  indicator = "icon",
}: SaveStatusNoteProps): ReactElement | null {
  const { common } = useWording().messages;
  if (entry.status === "saving") {
    return (
      <StatusNote tone="progress" text={common.saving} indicator={indicator} />
    );
  }
  if (entry.status === "saved") {
    return (
      <StatusNote tone="success" text={common.saved} indicator={indicator} />
    );
  }
  if (entry.status === "failed") {
    return (
      <StatusNote
        tone="error"
        text={common.saveFailed}
        indicator={indicator}
        {...(entry.canRetry
          ? { action: { label: common.retry, onClick: entry.retry } }
          : {})}
      />
    );
  }
  return null;
}
