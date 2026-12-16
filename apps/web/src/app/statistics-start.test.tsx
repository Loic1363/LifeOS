import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import { createDataClient } from "../data";
import { appRoutes } from "./routes";

let api: FakeApi;

async function openSection(): Promise<HTMLElement> {
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider
        router={createMemoryRouter(appRoutes, {
          initialEntries: ["/settings"],
        })}
      />
    </AppProviders>,
  );
  return within(screen.getByRole("main")).findByRole("region", {
    name: "Statistics",
  });
}

const field = (section: HTMLElement): HTMLElement =>
  within(section).getByLabelText("Count statistics from");

const button = (section: HTMLElement, name: string): HTMLElement =>
  within(section).getByRole("button", { name });

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-12-15T12:00:00+01:00"),
  });
  api = new FakeApi("2026-12-15");
  api.install();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Settings, Statistics", () => {
  it("shows the automatic date and what an earlier one brings", async () => {
    const section = await openSection();
    await within(section).findByLabelText("Count statistics from");

    expect(field(section)).toHaveValue("2026-09-17");
    expect(field(section)).toHaveAttribute("max", "2026-12-15");
    expect(
      within(section).getByText(
        "17 Sep 2026 is the first day with an entry. An earlier date brings longer series and more links.",
      ),
    ).toBeInTheDocument();
    expect(button(section, "Save")).toBeDisabled();
    expect(
      within(section).queryByRole("button", { name: "Use the first day" }),
    ).toBeNull();
  });

  it("saves another date, then goes back to the first day", async () => {
    const section = await openSection();
    await within(section).findByLabelText("Count statistics from");
    fireEvent.change(field(section), { target: { value: "2026-11-25" } });
    fireEvent.click(button(section, "Save"));

    const automatic = await within(section).findByRole("button", {
      name: "Use the first day",
    });
    expect(api.lastSavedBody()).toEqual({ date: "2026-11-25" });
    expect(field(section)).toHaveValue("2026-11-25");
    expect(
      within(section).getByText(
        /^The first day with an entry is 17 Sep 2026\./,
      ),
    ).toBeInTheDocument();

    fireEvent.click(automatic);
    expect(
      await within(section).findByText(/^17 Sep 2026 is the first day/),
    ).toBeInTheDocument();
    expect(api.lastSavedBody()).toEqual({ date: null });
    expect(field(section)).toHaveValue("2026-09-17");
  });

  it("refuses a day after today without asking the server", async () => {
    const section = await openSection();
    await within(section).findByLabelText("Count statistics from");
    fireEvent.change(field(section), { target: { value: "2026-12-16" } });

    expect(within(section).getByRole("alert")).toHaveTextContent(
      "Choose a day up to today.",
    );
    expect(button(section, "Save")).toBeDisabled();
  });

  it("keeps the typed date and says so when the save fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    api.statisticsStartRefused = true;
    const section = await openSection();
    await within(section).findByLabelText("Count statistics from");
    fireEvent.change(field(section), { target: { value: "2026-11-25" } });
    fireEvent.click(button(section, "Save"));

    expect(await within(section).findByRole("alert")).toHaveTextContent(
      "The date could not be saved. Try again later.",
    );
    expect(field(section)).toHaveValue("2026-11-25");
    expect(button(section, "Save")).toBeEnabled();
  });

  it("says that nothing is logged yet", async () => {
    api.statisticsStart = {
      chosen: null,
      firstDay: null,
      from: "2026-12-15",
    };
    const section = await openSection();
    await within(section).findByLabelText("Count statistics from");

    expect(
      within(section).getByText(/^Nothing is logged yet\. The first day/),
    ).toBeInTheDocument();
  });
});
