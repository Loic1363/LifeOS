import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { errorDetails } from "./error-details";
import { ErrorPage } from "./ErrorPage";
import { NotFoundPage } from "./NotFoundPage";
import { ServerUnreachablePage } from "./ServerUnreachablePage";

describe("NotFoundPage", () => {
  it("says the page does not exist and leads back to Today", () => {
    const onGoToToday = vi.fn();
    render(<NotFoundPage onGoToToday={onGoToToday} />);
    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Go to Today" }));
    expect(onGoToToday).toHaveBeenCalledOnce();
  });
});

describe("ErrorPage", () => {
  it("offers to reload", () => {
    const onReload = vi.fn();
    render(<ErrorPage onReload={onReload} />);
    expect(
      screen.getByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Technical details")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect(onReload).toHaveBeenCalledOnce();
  });

  it("folds the technical details when it is given them", () => {
    render(<ErrorPage details="TypeError: boom" onReload={vi.fn()} />);
    expect(screen.getByText("Technical details")).toBeInTheDocument();
    expect(screen.getByText("TypeError: boom")).toBeInTheDocument();
  });
});

describe("ServerUnreachablePage", () => {
  it("says the server cannot be reached and offers to retry", () => {
    const onRetry = vi.fn();
    render(<ServerUnreachablePage onRetry={onRetry} />);
    expect(
      screen.getByRole("heading", { name: "LifeOS can't reach its server" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("errorDetails", () => {
  it("prefers the stack of an error", () => {
    const error = new Error("boom");
    expect(errorDetails(error)).toBe(error.stack);
  });

  it("describes anything else as text", () => {
    expect(errorDetails("plain")).toBe("plain");
    expect(errorDetails({ status: 500 })).toBe('{\n  "status": 500\n}');
  });
});
