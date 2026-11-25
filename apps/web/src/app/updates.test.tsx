import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UpdatesResponse } from "@lifeos/contracts";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import { FILES_PASSWORD } from "../../test/fake-updates-api";
import { createDataClient } from "../data";
import { OFFER_SHOWN_KEY } from "../features/updates/UpdatesProvider";
import {
  RESTORING_PLAN,
  ROLLED_BACK_OPERATION,
  RUNNING_OPERATION,
  SAMPLE_OLDER_RELEASE,
  SAMPLE_RELEASE,
  SUCCEEDED_OPERATION,
} from "../features/updates/update-samples";
import { appRoutes } from "./routes";

const TODAY = "2026-12-01";

let api: FakeApi;

const READABLE: UpdatesResponse = {
  installedVersion: "0.2.0",
  updaterStatus: "reachable",
  releases: [
    SAMPLE_RELEASE,
    { ...SAMPLE_OLDER_RELEASE, relation: "installed", refusal: "installed" },
  ],
  releasesState: {
    status: "readable",
    detail: null,
    checkedAt: "2026-12-01T10:00:00.000Z",
  },
  automatic: false,
  offer: "0.2.1",
  releasesToken: { set: true, expiresOn: "2027-11-26" },
  registryTokenExpiresOn: null,
  operation: null,
  lastOperation: null,
  notice: null,
};

function renderAt(path: string): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-12-01T21:00:00+01:00"),
  });
  sessionStorage.clear();
  localStorage.clear();
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the dialog of a new version", () => {
  it("shows the version, its date and its notes with the three answers, once per session", async () => {
    api.updates.updates = READABLE;
    renderAt("/");
    const dialog = await screen.findByRole("dialog", {
      name: "LifeOS 0.2.1 is available",
    });
    expect(
      within(dialog).getByText(/Recurring home tasks/),
    ).toBeInTheDocument();
    expect(
      within(dialog).getAllByRole("link", { name: "report" })[0],
    ).toHaveAttribute(
      "href",
      "https://github.com/owner/lifeos/blob/v0.2.1/docs/reports/0034-home-upkeep.md",
    );
    expect(
      within(dialog).getByText("Published 1 Dec 2026"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Update now" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Skip this version" }),
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Later" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(api.updates.callsTo("/updates/remind-later")).toBe(1);
    });
    expect(sessionStorage.getItem(OFFER_SHOWN_KEY)).toBe("1");
  });

  it("is not shown again in the same session", async () => {
    api.updates.updates = READABLE;
    sessionStorage.setItem(OFFER_SHOWN_KEY, "1");
    renderAt("/settings");
    await screen.findByRole("heading", { name: "Settings" });
    expect(
      screen.queryByRole("dialog", { name: "LifeOS 0.2.1 is available" }),
    ).not.toBeInTheDocument();
  });

  it("skips a version without a password", async () => {
    api.updates.updates = READABLE;
    renderAt("/");
    const dialog = await screen.findByRole("dialog", {
      name: "LifeOS 0.2.1 is available",
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Skip this version" }),
    );
    await waitFor(() => {
      expect(api.updates.callsTo("/updates/skip")).toBe(1);
    });
  });

  it("is never shown during an operation, which shows its progress instead", async () => {
    api.updates.updates = { ...READABLE, operation: RUNNING_OPERATION };
    api.updates.progress = [
      { operation: RUNNING_OPERATION, lastOperation: null },
    ];
    renderAt("/");
    const progress = await screen.findByRole("dialog", {
      name: "Installing LifeOS 0.2.1",
    });
    expect(
      within(
        within(progress).getByRole("list", {
          name: "Steps of the installation",
        }),
      ).getByText("Start 0.2.1"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "LifeOS 0.2.1 is available" }),
    ).not.toBeInTheDocument();
  });

  it("installs with the Files password, follows the progress through the restart and offers to reload", async () => {
    api.updates.updates = READABLE;
    api.updates.started = RUNNING_OPERATION;
    api.updates.progress = [
      { operation: RUNNING_OPERATION, lastOperation: null },
    ];
    renderAt("/");
    const dialog = await screen.findByRole("dialog", {
      name: "LifeOS 0.2.1 is available",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Update now" }));
    fireEvent.change(within(dialog).getByLabelText("Files password"), {
      target: { value: "wrong" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Install 0.2.1" }),
    );
    expect(
      await within(dialog).findByText("The password is not correct"),
    ).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText("Files password"), {
      target: { value: FILES_PASSWORD },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Install 0.2.1" }),
    );
    const progress = await screen.findByRole("dialog", {
      name: "Installing LifeOS 0.2.1",
    });
    expect(
      api.updates.requests
        .filter((request) => request.path === "/updates/install")
        .at(-1)?.body,
    ).toEqual({
      version: "0.2.1",
      password: FILES_PASSWORD,
      acceptedRestore: null,
    });
    api.offline = true;
    expect(
      await within(progress).findByText(
        "LifeOS is restarting. This page reconnects by itself.",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/LifeOS cannot reach its server/i),
    ).not.toBeInTheDocument();
    api.updates.progress = [
      { operation: null, lastOperation: SUCCEEDED_OPERATION },
    ];
    api.offline = false;
    const done = await screen.findByRole(
      "dialog",
      { name: "LifeOS 0.2.1 is installed" },
      { timeout: 5000 },
    );
    expect(
      within(done).getByRole("button", { name: "Reload LifeOS" }),
    ).toBeInTheDocument();
    expect(
      within(done).getByRole("button", { name: "Details" }),
    ).toBeInTheDocument();
  });
});

describe("the notice after a night", () => {
  it("says once that LifeOS was updated, with the notes", async () => {
    api.updates.updates = {
      ...READABLE,
      offer: null,
      installedVersion: "0.2.1",
      lastOperation: { ...SUCCEEDED_OPERATION, trigger: "automatic" },
      notice: { ...SUCCEEDED_OPERATION, trigger: "automatic" },
    };
    renderAt("/");
    const notice = await screen.findByRole("dialog", {
      name: "LifeOS was updated to 0.2.1 overnight",
    });
    expect(
      within(notice).getByText(/Recurring home tasks/),
    ).toBeInTheDocument();
    fireEvent.click(within(notice).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      expect(api.updates.callsTo("/updates/notice-seen")).toBe(1);
    });
  });

  it("says that a version failed and LifeOS went back, with the reason and the details", async () => {
    api.updates.updates = {
      ...READABLE,
      offer: null,
      notice: ROLLED_BACK_OPERATION,
      lastOperation: ROLLED_BACK_OPERATION,
    };
    const router = renderAt("/");
    const notice = await screen.findByRole("dialog", {
      name: "Version 0.2.1 failed and LifeOS went back to 0.2.0",
    });
    expect(
      within(notice).getByText("The service api keeps stopping (restarting)."),
    ).toBeInTheDocument();
    fireEvent.click(within(notice).getByRole("button", { name: "Details" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/settings/versions");
    });
    expect(router.state.location.search).toBe(
      `?operation=${ROLLED_BACK_OPERATION.id}`,
    );
  });
});

describe("Settings → Versions", () => {
  it("shows the warning with the date of the backup before going back over a migration", async () => {
    sessionStorage.setItem(OFFER_SHOWN_KEY, "1");
    api.updates.updates = {
      ...READABLE,
      installedVersion: "0.2.1",
      offer: null,
      releases: [
        { ...SAMPLE_RELEASE, relation: "installed", refusal: "installed" },
        SAMPLE_OLDER_RELEASE,
      ],
    };
    api.updates.plans.set("0.2.0", RESTORING_PLAN);
    renderAt("/settings/versions");
    fireEvent.click(
      await screen.findByRole("button", { name: "Go back to 0.2.0" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Go back to LifeOS 0.2.0",
    });
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Going back to 0.2.0 restores the backup of 1 Dec 2026, 21:01",
    );
    expect(
      within(dialog).getByRole("button", {
        name: "Restore the backup and go back",
      }),
    ).toBeDisabled();
  });

  it("asks the Files password to turn automatic updates on, off by default", async () => {
    sessionStorage.setItem(OFFER_SHOWN_KEY, "1");
    api.updates.updates = { ...READABLE, offer: null };
    renderAt("/settings/versions");
    const toggle = await screen.findByRole("switch", {
      name: "Install new versions automatically",
    });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    fireEvent.change(screen.getByLabelText("Files password"), {
      target: { value: FILES_PASSWORD },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Turn automatic updates on" }),
    );
    await waitFor(() => {
      expect(api.updates.updates.automatic).toBe(true);
    });
  });

  it("hides pre-releases unless asked", async () => {
    sessionStorage.setItem(OFFER_SHOWN_KEY, "1");
    api.updates.updates = {
      ...READABLE,
      offer: null,
      releases: [
        { ...SAMPLE_RELEASE, version: "0.3.0-rc.1", prerelease: true },
        ...READABLE.releases,
      ],
    };
    renderAt("/settings/versions");
    expect(
      await screen.findByText("1 pre-release is hidden."),
    ).toBeInTheDocument();
    expect(screen.queryByText("0.3.0-rc.1")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "Show pre-releases" }));
    expect(screen.getByText("0.3.0-rc.1")).toBeInTheDocument();
  });

  it("says why releases cannot be read without a token", async () => {
    api.updates.updates = {
      ...READABLE,
      offer: null,
      releases: [],
      releasesState: { status: "no-token", detail: null, checkedAt: null },
      releasesToken: { set: false, expiresOn: null },
    };
    renderAt("/settings/versions");
    expect(
      await screen.findByText(
        "Releases cannot be read: no releases token is set. Enter one under Tokens.",
      ),
    ).toBeInTheDocument();
  });
});

describe("Settings → System status", () => {
  it("puts the problems first and says what to do", async () => {
    sessionStorage.setItem(OFFER_SHOWN_KEY, "1");
    renderAt("/settings/status");
    expect(
      await screen.findByRole("heading", { name: "2 problems need attention" }),
    ).toBeInTheDocument();
    const checks = screen.getByRole("list", { name: "Checks, problems first" });
    const titles = [...checks.querySelectorAll(":scope > li")].map(
      (item) => item.querySelector("span + div > span")?.textContent,
    );
    expect(titles.slice(0, 2)).toEqual([
      "Services",
      "Free space of the LifeOS data",
    ]);
    expect(
      within(checks).getByText(
        'Updates are refused below 3 GB free. Remove the images of old versions (runbook, "Disk space").',
      ),
    ).toBeInTheDocument();
  });

  it("is reached through the tabs of Settings", async () => {
    sessionStorage.setItem(OFFER_SHOWN_KEY, "1");
    const router = renderAt("/settings");
    fireEvent.click(await screen.findByRole("link", { name: "System status" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/settings/status");
    });
  });
});
