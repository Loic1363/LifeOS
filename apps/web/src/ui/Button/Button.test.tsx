import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { IconButton } from "../IconButton/IconButton";
import { Button } from "./Button";

describe("Button", () => {
  it("renders the secondary variant by default", () => {
    render(<Button>Export</Button>);
    expect(screen.getByRole("button", { name: "Export" })).toHaveAttribute(
      "data-variant",
      "secondary",
    );
  });

  it("renders the primary variant with its icon", () => {
    render(
      <Button variant="primary" icon={<svg data-testid="icon" />}>
        New entry
      </Button>,
    );
    const button = screen.getByRole("button", { name: "New entry" });
    expect(button).toHaveAttribute("data-variant", "primary");
    expect(button).toContainElement(screen.getByTestId("icon"));
  });

  it("takes a longer accessible name than its short text when one is given", () => {
    render(<Button label="Log weight">Log</Button>);
    const button = screen.getByRole("button", { name: "Log weight" });

    expect(button).toHaveTextContent("Log");
    expect(screen.queryByRole("button", { name: "Log" })).toBeNull();
  });

  it("renders the danger variant for a removal", () => {
    render(<Button variant="danger">Delete</Button>);
    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute(
      "data-variant",
      "danger",
    );
  });

  it("reports clicks", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Export</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("ignores clicks when disabled", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Export
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Export" });
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("IconButton", () => {
  it("is named by its label and reports clicks", () => {
    const onClick = vi.fn();
    render(<IconButton icon={<svg />} label="Help" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("ignores clicks when disabled", () => {
    const onClick = vi.fn();
    render(
      <IconButton icon={<svg />} label="Help" disabled onClick={onClick} />,
    );
    const button = screen.getByRole("button", { name: "Help" });
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });
});
