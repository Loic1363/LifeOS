import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SyncControl } from "./SyncControl";

describe("SyncControl", () => {
  it("shows its status beside the action and starts on click", () => {
    const onSync = vi.fn();
    render(
      <SyncControl
        state="idle"
        status="Synced 12 min ago"
        actionLabel="Sync Garmin"
        onSync={onSync}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Synced 12 min ago");
    fireEvent.click(screen.getByRole("button", { name: "Sync Garmin" }));
    expect(onSync).toHaveBeenCalledOnce();
  });

  it("cannot start again while it runs", () => {
    render(
      <SyncControl
        state="running"
        status="Syncing…"
        actionLabel="Sync Garmin"
        onSync={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Sync Garmin" })).toBeDisabled();
  });

  it("marks an error state", () => {
    const { container } = render(
      <SyncControl
        state="error"
        status="Sync failed: Garmin unavailable"
        actionLabel="Sync Garmin"
        onSync={vi.fn()}
      />,
    );

    expect(container.firstElementChild).toHaveAttribute("data-state", "error");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sync failed: Garmin unavailable",
    );
  });

  it("fits in one icon button whose name carries the status when compact", () => {
    render(
      <SyncControl
        state="error"
        status="Sync failed: Garmin unavailable"
        actionLabel="Sync Garmin"
        compact
        onSync={vi.fn()}
      />,
    );

    const button = screen.getByRole("button", {
      name: "Sync Garmin · Sync failed: Garmin unavailable",
    });
    expect(button).toHaveAttribute("data-state", "error");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
