import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import { FILES_PASSWORD } from "../../test/fake-updates-api";
import { createDataClient } from "../data";
import {
  AFTER_RESET_STATE,
  EXPIRED_RESET,
  NEVER_RESET_STATE,
  UNDO_OPERATION,
  WITHOUT_UPDATER_STATE,
} from "../features/settings/fresh-start-samples";
import { STATUS_WITH_PROBLEMS } from "../features/updates/update-samples";
import { appRoutes } from "./routes";

const TODAY = "2026-11-27";

let api: FakeApi;

function renderAt(path: string): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

const zone = (): Promise<HTMLElement> =>
  screen.findByRole("region", { name: "Fresh start" });

async function continued(weight = "99.4"): Promise<HTMLElement> {
  const region = await zone();
  fireEvent.change(await within(region).findByLabelText("Today's weight"), {
    target: { value: weight },
  });
  fireEvent.click(within(region).getByRole("button", { name: "Continue" }));
  return screen.findByRole("dialog", { name: "Start fresh from today?" });
}

function resetRequests(): unknown[] {
  return api.updates.requests
    .filter((request) => request.path === "/fresh-start/reset")
    .map((request) => request.body);
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-27T22:00:00+01:00"),
  });
  api = new FakeApi(TODAY);
  api.install();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Settings, the Fresh start section", () => {
  it("comes last, as a danger zone, with the six categories checked and what each deletes and keeps", async () => {
    renderAt("/settings");
    const region = await zone();

    expect(screen.getByText("Danger zone")).toBeInTheDocument();
    const options = await within(region).findByRole("list", {
      name: "What to reset",
    });
    expect(
      within(options)
        .getAllByRole("checkbox")
        .map((box) => [
          box.getAttribute("aria-label"),
          (box as HTMLInputElement).checked,
        ]),
    ).toEqual([
      ["Drinks and alcohol", true],
      ["Outings", true],
      ["Gym sessions", true],
      ["Other daily entries", true],
      ["Milestones", true],
      ["Routines history", true],
    ]);
    expect(
      within(options).getByText(
        "Deletes every outing. Keeps the names of the people you saw.",
      ),
    ).toBeInTheDocument();
    expect(
      within(region).getByText(
        "Last recorded weight: 101 kg on Sun 15 Nov 2026. The 11 days since then get an estimated weight, shown as estimated.",
      ),
    ).toBeInTheDocument();
  });

  it("does not continue without a weight a day accepts", async () => {
    renderAt("/settings");
    const region = await zone();
    const proceed = await within(region).findByRole("button", {
      name: "Continue",
    });

    expect(proceed).toBeDisabled();
    fireEvent.change(within(region).getByLabelText("Today's weight"), {
      target: { value: "5" },
    });
    expect(proceed).toBeDisabled();
    expect(
      within(region).getByText("Enter a weight between 20 and 300 kg."),
    ).toBeInTheDocument();
    fireEvent.change(within(region).getByLabelText("Today's weight"), {
      target: { value: "99,4" },
    });
    expect(proceed).toBeEnabled();
  });

  it("says why a fresh start is not possible without an updater", async () => {
    api.updates.freshStart = WITHOUT_UPDATER_STATE;
    renderAt("/settings");
    const region = await zone();

    expect(
      await within(region).findByText(/A fresh start needs the updater/),
    ).toBeInTheDocument();
    fireEvent.change(within(region).getByLabelText("Today's weight"), {
      target: { value: "99.4" },
    });
    expect(
      within(region).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });

  it("lists the chosen categories, the backup and the undo, and asks for RESET and the Files password", async () => {
    renderAt("/settings");
    const region = await zone();
    fireEvent.click(
      await within(region).findByRole("checkbox", { name: "Gym sessions" }),
    );

    const dialog = await continued();

    expect(
      within(within(dialog).getByRole("list", { name: "Statistics deleted" }))
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Drinks and alcohol",
      "Outings",
      "Other daily entries",
      "Milestones",
      "Routines history",
    ]);
    expect(
      within(dialog).getByText(
        "A backup of everything is taken first. Nothing is deleted if it fails.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "You can undo the fresh start for 7 days, from this section.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/11 days between Sun 15 Nov 2026 and today/),
    ).toBeInTheDocument();
    const confirm = within(dialog).getByRole("button", {
      name: "Reset and start fresh",
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText("Type RESET to confirm"), {
      target: { value: "reset" },
    });
    fireEvent.change(within(dialog).getByLabelText("Files password"), {
      target: { value: FILES_PASSWORD },
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText("Type RESET to confirm"), {
      target: { value: "RESET" },
    });
    expect(confirm).toBeEnabled();
    expect(resetRequests()).toEqual([]);
  });

  it("resets, confirms with the new start date and offers the undo with its deadline", async () => {
    renderAt("/settings");
    const dialog = await continued();
    fireEvent.change(within(dialog).getByLabelText("Type RESET to confirm"), {
      target: { value: "RESET" },
    });
    fireEvent.change(within(dialog).getByLabelText("Files password"), {
      target: { value: FILES_PASSWORD },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Reset and start fresh" }),
    );

    const region = await zone();
    const title = await within(region).findByText("Fresh start done");
    const result = title.closest("div") ?? region;
    expect(result).toHaveAttribute("role", "status");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      within(result).getByText(/LifeOS counts from Fri 27 Nov 2026\./),
    ).toBeInTheDocument();
    expect(
      within(result).getByText("You can undo it until 4 Dec 2026, 22:10."),
    ).toBeInTheDocument();
    expect(
      within(result).getByRole("button", { name: "Undo the reset" }),
    ).toBeInTheDocument();
    expect(resetRequests()).toEqual([
      {
        categories: [
          "drinks",
          "outings",
          "gym",
          "daily",
          "milestones",
          "plans",
        ],
        todayWeightKg: 99.4,
        confirmation: "RESET",
        password: FILES_PASSWORD,
      },
    ]);
  });

  it("keeps the dialog and says so when the password is wrong", async () => {
    renderAt("/settings");
    const dialog = await continued();
    fireEvent.change(within(dialog).getByLabelText("Type RESET to confirm"), {
      target: { value: "RESET" },
    });
    fireEvent.change(within(dialog).getByLabelText("Files password"), {
      target: { value: "not the password" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Reset and start fresh" }),
    );

    expect(
      await within(dialog).findByText("The password is not correct"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Fresh start done")).toBeNull();
    expect(resetRequests()).toHaveLength(1);
  });

  it("warns with the date of the backup before the undo, then follows the restore", async () => {
    api.updates.freshStart = AFTER_RESET_STATE;
    api.updates.started = UNDO_OPERATION;
    api.updates.progress = [{ operation: UNDO_OPERATION, lastOperation: null }];
    renderAt("/settings");
    const region = await zone();

    fireEvent.click(
      await within(region).findByRole("button", { name: "Undo the reset" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Undo the fresh start?",
    });
    expect(
      within(dialog).getByText(
        /Undoing restores the backup of 27 Nov 2026, 22:10, taken just before the fresh start\. Everything entered in LifeOS since 27 Nov 2026, 22:10 will be lost from LifeOS\./,
      ),
    ).toBeInTheDocument();
    const confirm = within(dialog).getByRole("button", {
      name: "Restore the backup and undo",
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText("Files password"), {
      target: { value: FILES_PASSWORD },
    });
    fireEvent.click(confirm);

    const progress = await screen.findByRole("dialog", {
      name: "Undoing the fresh start",
    });
    expect(
      within(progress).getByText("Restore in progress"),
    ).toBeInTheDocument();
    expect(
      within(
        within(progress).getByRole("list", { name: "Steps of the restore" }),
      )
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining("Stop LifeOS"),
      expect.stringContaining("Restore the backup of 27 Nov 2026, 22:10"),
      expect.stringContaining("Start LifeOS again"),
      expect.stringContaining("Check that LifeOS is healthy"),
      expect.stringContaining("Remove the database kept aside"),
    ]);
    expect(
      api.updates.requests.find(
        (request) => request.path === "/fresh-start/undo",
      )?.body,
    ).toEqual({ password: FILES_PASSWORD });
  });

  it("no longer offers the undo after seven days", async () => {
    api.updates.freshStart = {
      ...AFTER_RESET_STATE,
      lastReset: EXPIRED_RESET,
    };
    renderAt("/settings");
    const region = await zone();

    expect(
      await within(region).findByText(
        "It can no longer be undone: more than 7 days have passed.",
      ),
    ).toBeInTheDocument();
    expect(
      within(region).queryByRole("button", { name: "Undo the reset" }),
    ).toBeNull();
  });
});

describe("System status after a fresh start", () => {
  it("shows the last fresh start and until when it can be undone", async () => {
    api.updates.status = {
      ...STATUS_WITH_PROBLEMS,
      freshStart: { state: "ok", last: AFTER_RESET_STATE.lastReset },
    };
    renderAt("/settings/status");

    const checks = await screen.findByRole("list", {
      name: "Checks, problems first",
    });
    const row = within(checks)
      .getAllByRole("listitem")
      .find((item) => item.textContent.includes("Last fresh start"));

    expect(row?.textContent).toContain(
      "27 Nov 2026, 22:10: LifeOS counts from Fri 27 Nov 2026.",
    );
    expect(row?.textContent).toContain(
      "You can undo it until 4 Dec 2026, 22:10.",
    );
  });

  it("says so when no fresh start was ever done", async () => {
    renderAt("/settings/status");

    expect(
      await screen.findByText("No fresh start was done on this installation."),
    ).toBeInTheDocument();
  });
});

describe("Today after a fresh start", () => {
  it("says the score builds up over thirty days, with the day reached", async () => {
    api.updates.freshStart = {
      ...AFTER_RESET_STATE,
      scoreBuildUp: { day: 3, days: 30 },
    };
    renderAt("/");

    expect(
      await screen.findByText(
        "Your score builds up over the 30 days after your fresh start (day 3 of 30).",
      ),
    ).toBeInTheDocument();
  });

  it("says nothing of the kind on an installation that never reset", async () => {
    api.updates.freshStart = NEVER_RESET_STATE;
    renderAt("/");

    await screen.findByRole("region", { name: "Progress" });
    await waitFor(() => {
      expect(api.updates.callsTo("/fresh-start")).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/Your score builds up/)).toBeNull();
  });

  it("labels the alcohol-free timer since your fresh start, without a last drink to edit", async () => {
    api.alcoholFreeStretch = {
      state: "counting",
      currentStretchStart: "2026-11-27T21:10:04.000Z",
      countedFrom: "fresh_start",
      lastDrinkDay: null,
      longestStretch: { start: "2026-11-27T21:10:04.000Z", end: null },
    };
    renderAt("/");

    const timer = await screen.findByRole("region", {
      name: "Alcohol-free stretch",
    });
    expect(
      await within(timer).findByText("since your fresh start"),
    ).toBeInTheDocument();
    expect(
      within(timer).queryByRole("button", { name: "Edit last drink" }),
    ).toBeNull();
  });
});
