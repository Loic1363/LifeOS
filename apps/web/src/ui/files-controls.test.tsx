import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { BottomSheet } from "./BottomSheet/BottomSheet";
import { Breadcrumb } from "./Breadcrumb/Breadcrumb";
import { FullScreenViewer } from "./FullScreenViewer/FullScreenViewer";
import { PasswordField } from "./PasswordField/PasswordField";

const TRAIL = [
  { label: "Files", href: "/files" },
  { label: "Photos", href: "/files/Photos" },
  { label: "2026", href: "/files/Photos/2026" },
];

describe("Breadcrumb", () => {
  it("links every step but the last, which is the current place", () => {
    render(<Breadcrumb label="Folders" items={TRAIL} onFollow={vi.fn()} />);
    const trail = screen.getByRole("navigation", { name: "Folders" });

    expect(
      within(trail)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Files", "/files"],
      ["Photos", "/files/Photos"],
    ]);
    expect(within(trail).getByText("2026")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("follows a plain click itself and leaves a modified click to the browser", () => {
    const onFollow = vi.fn();
    render(<Breadcrumb label="Folders" items={TRAIL} onFollow={onFollow} />);
    const photos = screen.getByRole("link", { name: "Photos" });

    expect(fireEvent.click(photos)).toBe(false);
    expect(onFollow).toHaveBeenCalledWith(TRAIL[1], 1);

    const leftToTheBrowser = vi.fn((event: Event) => {
      event.preventDefault();
    });
    document.addEventListener("click", leftToTheBrowser, { once: true });
    fireEvent.click(photos, { ctrlKey: true });
    expect(leftToTheBrowser).toHaveBeenCalledTimes(1);
    expect(onFollow).toHaveBeenCalledTimes(1);
  });

  it("shows a single step as the current place", () => {
    render(
      <Breadcrumb
        label="Folders"
        items={TRAIL.slice(0, 1)}
        onFollow={vi.fn()}
      />,
    );

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Files")).toHaveAttribute("aria-current", "page");
  });
});

describe("PasswordField", () => {
  it("hides what is typed and tells the browser which password it is", () => {
    const onChange = vi.fn();
    render(
      <PasswordField
        label="Files password"
        value=""
        purpose="current"
        onChange={onChange}
      />,
    );
    const field = screen.getByLabelText("Files password");

    expect(field).toHaveAttribute("type", "password");
    expect(field).toHaveAttribute("autocomplete", "current-password");
    fireEvent.change(field, { target: { value: "secret" } });
    expect(onChange).toHaveBeenCalledWith("secret");
  });

  it("asks password managers for a new password when it is one", () => {
    render(
      <PasswordField
        label="New password"
        value=""
        purpose="new"
        hint="At least 8 characters"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("New password")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
    expect(screen.getByLabelText("New password")).toHaveAccessibleDescription(
      "At least 8 characters",
    );
  });

  it("shows an error in place of the hint and announces it", () => {
    render(
      <PasswordField
        label="Files password"
        value=""
        purpose="current"
        hint="Hint"
        error="Wrong password"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Wrong password");
    expect(screen.queryByText("Hint")).toBeNull();
    expect(screen.getByLabelText("Files password")).toBeInvalid();
  });

  it("submits on Enter", () => {
    const onEnter = vi.fn();
    render(
      <PasswordField
        label="Files password"
        value="x"
        purpose="current"
        onChange={vi.fn()}
        onEnter={onEnter}
      />,
    );

    fireEvent.keyDown(screen.getByLabelText("Files password"), {
      key: "Enter",
    });
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
});

function SheetHarness(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        More
      </button>
      <BottomSheet
        open={open}
        label="Actions for a.txt"
        heading="a.txt"
        onClose={() => {
          setOpen(false);
        }}
      >
        <button type="button">Rename</button>
        <button type="button">Delete</button>
      </BottomSheet>
    </>
  );
}

describe("BottomSheet", () => {
  it("renders nothing while closed", () => {
    render(<SheetHarness />);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens as a dialog on its first action and keeps the focus inside", () => {
    render(<SheetHarness />);
    const trigger = screen.getByRole("button", { name: "More" });
    trigger.focus();
    fireEvent.click(trigger);
    const sheet = screen.getByRole("dialog", { name: "Actions for a.txt" });
    const rename = within(sheet).getByRole("button", { name: "Rename" });
    const remove = within(sheet).getByRole("button", { name: "Delete" });

    expect(sheet).toHaveAttribute("aria-modal", "true");
    expect(rename).toHaveFocus();
    remove.focus();
    fireEvent.keyDown(remove, { key: "Tab" });
    expect(rename).toHaveFocus();
    fireEvent.keyDown(rename, { key: "Tab", shiftKey: true });
    expect(remove).toHaveFocus();
  });

  it("closes on Escape and on its backdrop, back on what opened it", () => {
    render(<SheetHarness />);
    const trigger = screen.getByRole("button", { name: "More" });
    trigger.focus();

    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId("sheet-backdrop"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("FullScreenViewer", () => {
  it("shows its title, its detail, its actions and its content in a dialog", () => {
    render(
      <FullScreenViewer
        label="Preview of beach.jpg"
        title="beach.jpg"
        detail="Image · 2.3 MB"
        actions={<button type="button">Download</button>}
        onClose={vi.fn()}
      >
        <img src="/beach.jpg" alt="beach.jpg" />
      </FullScreenViewer>,
    );
    const viewer = screen.getByRole("dialog", { name: "Preview of beach.jpg" });

    expect(viewer).toHaveAttribute("aria-modal", "true");
    expect(
      within(viewer).getByRole("heading", { name: "beach.jpg" }),
    ).toBeInTheDocument();
    expect(within(viewer).getByText("Image · 2.3 MB")).toBeInTheDocument();
    expect(within(viewer).getByRole("img")).toBeInTheDocument();
    expect(
      within(viewer).getByRole("button", { name: "Download" }),
    ).toHaveFocus();
  });

  it("closes with its button and with Escape", () => {
    const onClose = vi.fn();
    render(
      <FullScreenViewer label="Preview" title="a.txt" onClose={onClose}>
        text
      </FullScreenViewer>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("steps with its two buttons and with the arrow keys", () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    render(
      <FullScreenViewer
        label="Preview"
        title="b.jpg"
        previousLabel="Previous image"
        nextLabel="Next image"
        onPrevious={onPrevious}
        onNext={onNext}
        onClose={vi.fn()}
      >
        picture
      </FullScreenViewer>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Previous image" }));
    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    fireEvent.keyDown(document, { key: "ArrowLeft" });
    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(onPrevious).toHaveBeenCalledTimes(2);
    expect(onNext).toHaveBeenCalledTimes(2);
  });

  it("offers no step at either end", () => {
    render(
      <FullScreenViewer label="Preview" title="only.jpg" onClose={vi.fn()}>
        picture
      </FullScreenViewer>,
    );

    expect(screen.queryByRole("button", { name: "Previous" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });
});
