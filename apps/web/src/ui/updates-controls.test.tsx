import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "./Dialog/Dialog";
import { SectionTabs, centeredShift } from "./SectionTabs/SectionTabs";
import { StatusList } from "./StatusList/StatusList";
import { StepList } from "./StepList/StepList";

describe("SectionTabs", () => {
  it("brings the current tab to the middle of a bar that is too narrow", () => {
    const bar = { left: 16, width: 358 };

    expect(centeredShift(bar, { left: 500, width: 60 })).toBe(335);
    expect(centeredShift(bar, { left: 165, width: 60 })).toBe(0);
  });

  it("marks the current tab and follows a plain click without leaving the page", () => {
    const onFollow = vi.fn();
    render(
      <SectionTabs
        label="Settings"
        current="versions"
        onFollow={onFollow}
        tabs={[
          { key: "general", label: "General", href: "/settings" },
          { key: "versions", label: "Versions", href: "/settings/versions" },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Versions" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const general = screen.getByRole("link", { name: "General" });
    expect(general).toHaveAttribute("href", "/settings");
    fireEvent.click(general);
    expect(onFollow).toHaveBeenCalledWith("general");
    fireEvent.click(general, { ctrlKey: true });
    expect(onFollow).toHaveBeenCalledTimes(1);
  });
});

describe("StepList", () => {
  it("says the state of each step and marks the current one", () => {
    render(
      <StepList
        label="Steps"
        steps={[
          { key: "a", label: "Back up", state: "done" },
          { key: "b", label: "Start", state: "running" },
          { key: "c", label: "Check", state: "waiting" },
        ]}
      />,
    );
    const items = within(
      screen.getByRole("list", { name: "Steps" }),
    ).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Back up, done",
      "Start, in progress",
      "Check, to do",
    ]);
    expect(items[1]).toHaveAttribute("aria-current", "step");
  });
});

describe("StatusList", () => {
  it("shows each check with its state, what is wrong and what to do", () => {
    render(
      <StatusList
        label="Checks"
        items={[
          {
            key: "disk",
            state: "problem",
            title: "Disk",
            detail: "2 GB free.",
            action: "Free space.",
          },
          { key: "db", state: "ok", title: "Database", detail: "It answers." },
        ]}
      />,
    );
    const [disk, database] = within(
      screen.getByRole("list", { name: "Checks" }),
    ).getAllByRole("listitem");
    expect(disk?.textContent).toBe("ProblemDisk2 GB free.Free space.");
    expect(database?.textContent).toBe("FineDatabaseIt answers.");
  });
});

describe("Dialog", () => {
  it("is a modal named by its title that closes with Escape", () => {
    const onClose = vi.fn();
    render(
      <Dialog
        title="LifeOS 0.2.1 is available"
        onClose={onClose}
        footer={<button type="button">Later</button>}
      >
        <p>Notes</p>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog", {
      name: "LifeOS 0.2.1 is available",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("can be shown inline, as in the style guide, without trapping anything", () => {
    const onClose = vi.fn();
    render(
      <Dialog title="Sample" presentation="inline" onClose={onClose}>
        <p>Body</p>
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Sample" })).not.toHaveAttribute(
      "aria-modal",
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});
