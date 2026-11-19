import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import { garminSync } from "../../test/fake-garmin-api";
import { NARROW_VIEWPORT_WIDTH, setViewportWidth } from "../../test/viewport";
import { appRoutes } from "./routes";
import { AppProviders } from "../../test/app-providers";
import { createDataClient } from "../data";

const POLL_MILLISECONDS = 10;

let api: FakeApi;

function renderApp(): void {
  const router = createMemoryRouter(appRoutes, { initialEntries: ["/"] });
  render(
    <AppProviders
      client={createDataClient({
        retries: 0,
        garminStatusPollMilliseconds: POLL_MILLISECONDS,
      })}
    >
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

function topBar(): HTMLElement {
  const bar = screen
    .getByRole("searchbox", { name: "Search" })
    .closest("header");
  if (bar === null) {
    throw new Error("The search field is outside the top bar");
  }
  return bar;
}

beforeEach(() => {
  api = new FakeApi("2026-11-13");
  api.garmin.status = {
    ...api.garmin.status,
    configured: true,
    lastSync: garminSync(1),
    lastSuccessAt: new Date(Date.now() - 12 * 60_000).toISOString(),
  };
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Garmin sync control", () => {
  it("shows the time of the last sync in the top bar", async () => {
    renderApp();

    expect(
      await within(topBar()).findByText("Synced 12 min ago"),
    ).toBeInTheDocument();
    expect(
      within(topBar()).getByRole("button", { name: "Sync Garmin" }),
    ).toBeEnabled();
  });

  it("spins while the sync runs, then shows its new time", async () => {
    renderApp();
    const button = await within(topBar()).findByRole("button", {
      name: "Sync Garmin",
    });
    await within(topBar()).findByText("Synced 12 min ago");

    fireEvent.click(button);

    expect(await within(topBar()).findByText("Syncing…")).toBeInTheDocument();
    expect(button).toBeDisabled();
    expect(api.requestsTo("POST", "/api/garmin/sync")).toHaveLength(1);

    api.garmin.finishSync("succeeded");
    api.garmin.status = {
      ...api.garmin.status,
      lastSuccessAt: new Date().toISOString(),
    };

    expect(
      await within(topBar()).findByText("Synced just now"),
    ).toBeInTheDocument();
    expect(button).toBeEnabled();
  });

  it("shows a short error message when the sync failed", async () => {
    renderApp();
    const button = await within(topBar()).findByRole("button", {
      name: "Sync Garmin",
    });
    await within(topBar()).findByText("Synced 12 min ago");

    fireEvent.click(button);
    await within(topBar()).findByText("Syncing…");
    api.garmin.finishSync("failed", "key_rejected");

    expect(
      await within(topBar()).findByText("Sync failed: Garmin key rejected"),
    ).toBeInTheDocument();
    expect(button).toBeEnabled();
  });

  it("reloads the Garmin data once a sync has finished", async () => {
    renderApp();
    const button = await within(topBar()).findByRole("button", {
      name: "Sync Garmin",
    });
    await within(topBar()).findByText("Synced 12 min ago");
    await waitFor(() => {
      expect(
        api.requests.some((request) => request.path === "/api/garmin/days"),
      ).toBe(true);
    });
    const loadsBefore = api.requests.filter(
      (request) => request.path === "/api/garmin/days",
    ).length;
    const scoresBefore = api.requestsTo("GET", "/api/score").length;

    fireEvent.click(button);
    await within(topBar()).findByText("Syncing…");
    api.garmin.finishSync("succeeded");

    await waitFor(() => {
      expect(
        api.requests.filter((request) => request.path === "/api/garmin/days")
          .length,
      ).toBeGreaterThan(loadsBefore);
      expect(api.requestsTo("GET", "/api/score").length).toBeGreaterThan(
        scoresBefore,
      );
    });
    expect(scoresBefore).toBeGreaterThan(0);
  });

  it("is a single icon button that carries its state on a narrow screen", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderApp();

    expect(
      await within(topBar()).findByRole("button", {
        name: "Sync Garmin · Synced 12 min ago",
      }),
    ).toBeInTheDocument();
  });
});

describe("the Garmin key banner", () => {
  it("warns from 14 days before the key expires", async () => {
    api.garmin.status = {
      ...api.garmin.status,
      keyExpiresOn: "2026-11-20",
      keyDaysLeft: 7,
    };
    renderApp();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your Garmin key expires on 20 Nov 2026. Create a new one in Garmin Connect and update the server.",
    );
  });

  it("stays hidden while the key has more than 14 days left or no known expiry", async () => {
    api.garmin.status = {
      ...api.garmin.status,
      keyExpiresOn: "2027-11-20",
      keyDaysLeft: 372,
    };
    renderApp();

    await within(topBar()).findByText("Synced 12 min ago");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
