import type { ReactElement } from "react";
import { StatusNote, type StatusIndicator } from "../../ui";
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
  if (entry.status === "saving") {
    return <StatusNote tone="progress" text="Saving…" indicator={indicator} />;
  }
  if (entry.status === "saved") {
    return <StatusNote tone="success" text="Saved" indicator={indicator} />;
  }
  if (entry.status === "failed") {
    return (
      <StatusNote
        tone="error"
        text="Couldn't save"
        indicator={indicator}
        {...(entry.canRetry
          ? { action: { label: "Retry", onClick: entry.retry } }
          : {})}
      />
    );
  }
  return null;
}
