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
import { UNCONFIGURED_STATUS, garminSync } from "../../test/fake-garmin-api";
import { NARROW_VIEWPORT_WIDTH, setViewportWidth } from "../../test/viewport";
import { createDataClient } from "../data";
import { themeRegistry, toCustomProperties } from "../style";
import { appRoutes } from "./routes";

const TODAY = "2026-11-18";
const dark = themeRegistry.resolve("default-dark");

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

const section = (name: string): Promise<HTMLElement> =>
  screen.findByRole("region", { name });

function rowsOf(region: HTMLElement): string[][] {
  return [...region.querySelectorAll("dl > div")].map((row) => [
    row.querySelector("dt")?.textContent ?? "",
    row.querySelector("dd")?.textContent ?? "",
  ]);
}

const accountChip = (): Promise<HTMLElement> =>
  screen.findByRole("button", { name: "Account: Loïc" });

async function openProfilePanel(): Promise<HTMLElement> {
  fireEvent.click(await accountChip());
  fireEvent.click(screen.getByRole("menuitem", { name: "Edit profile" }));
  const panel = await screen.findByRole("dialog", { name: "Profile" });
  await within(panel).findByLabelText("Display name");
  return panel;
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-18T12:00:00+01:00"),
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

describe('route "/settings"', () => {
  it("shows Appearance, Language, Profile, Goals, Statistics, Garmin, Files and About inside the shell", async () => {
    renderAt("/settings");
    const main = screen.getByRole("main");

    expect(
      await within(main).findByRole("heading", { level: 1, name: "Settings" }),
    ).toBeInTheDocument();
    expect(
      within(main)
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Appearance",
      "Language",
      "Profile",
      "Goals",
      "Statistics",
      "Garmin",
      "Files",
      "About",
      "Fresh start",
    ]);
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("offers each theme with a preview drawn in that theme, the current one chosen", async () => {
    renderAt("/settings");
    const themes = within(await section("Appearance")).getByRole("radiogroup", {
      name: "Theme",
    });

    expect(
      within(themes)
        .getAllByRole("radio")
        .map((radio) => [
          radio.closest("label")?.textContent,
          (radio as HTMLInputElement).checked,
        ]),
    ).toEqual([
      ["838Evolution scoreDefault", true],
      ["838Evolution scoreDefault Dark", false],
    ]);
    const preview = themes.querySelector<HTMLElement>(
      '[data-theme="default-dark"]',
    );
    expect(preview?.style.getPropertyValue("--color-surface-raised")).toBe(
      dark.color.surface.raised,
    );
    expect(preview?.querySelectorAll("[data-area]").length).toBe(13);
  });

  it("switches every page to the chosen theme at once and stores it through the API", async () => {
    const router = renderAt("/settings");
    const themes = within(await section("Appearance")).getByRole("radiogroup", {
      name: "Theme",
    });

    fireEvent.click(
      within(themes).getByRole("radio", { name: "Default Dark" }),
    );

    const root = document.documentElement;
    expect(root.dataset["theme"]).toBe("default-dark");
    for (const [name, value] of Object.entries(toCustomProperties(dark))) {
      expect(root.style.getPropertyValue(name), name).toBe(value);
    }
    await waitFor(() => {
      expect(api.settings).toEqual({
        themeId: "default-dark",
        styleId: "classic",
      });
    });
    expect(
      within(themes).getByRole<HTMLInputElement>("radio", {
        name: "Default Dark",
      }).checked,
    ).toBe(true);

    fireEvent.click(screen.getByRole("link", { name: "Today" }));
    expect(router.state.location.pathname).toBe("/");
    expect(root.dataset["theme"]).toBe("default-dark");
  });

  it("opens in the stored theme, as another browser would", async () => {
    api.settings = { themeId: "default-dark", styleId: "classic" };
    renderAt("/settings");

    await waitFor(() => {
      expect(document.documentElement.dataset["theme"]).toBe("default-dark");
    });
    const themes = within(await section("Appearance")).getByRole("radiogroup", {
      name: "Theme",
    });
    expect(
      within(themes).getByRole<HTMLInputElement>("radio", {
        name: "Default Dark",
      }).checked,
    ).toBe(true);
  });

  it("says when the theme could not be saved, back on the earlier one", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    renderAt("/settings");
    const appearance = await section("Appearance");
    await waitFor(() => {
      expect(api.requestsTo("GET", "/api/settings").length).toBeGreaterThan(0);
    });
    api.settingsSaveFails = true;

    fireEvent.click(
      within(appearance).getByRole("radio", { name: "Default Dark" }),
    );

    expect(await within(appearance).findByRole("alert")).toHaveTextContent(
      "Couldn't save the theme. It was put back.",
    );
    expect(document.documentElement.dataset["theme"]).toBe("default");
  });

  it("names a stored theme that is not installed", async () => {
    api.settings = { themeId: "pixel-art", styleId: "classic" };
    renderAt("/settings");

    expect(
      await within(await section("Appearance")).findByText(
        /The stored theme “pixel-art” is not installed here, so Default is shown\./,
      ),
    ).toBeInTheDocument();
  });

  it("offers each style with a preview of its arrangement, the stored Classic chosen", async () => {
    renderAt("/settings");
    const appearance = await section("Appearance");
    const styleCards = within(appearance).getByRole("radiogroup", {
      name: "Style",
    });

    expect(
      within(appearance)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Theme", "Style"]);
    expect(
      within(styleCards)
        .getAllByRole("radio")
        .map((radio) => [
          radio.getAttribute("value"),
          (radio as HTMLInputElement).checked,
        ]),
    ).toEqual([
      ["atlas", false],
      ["classic", true],
      ["source", false],
      ["studio", false],
    ]);
    expect(
      [...styleCards.querySelectorAll("[data-style-preview]")].map((preview) =>
        preview.getAttribute("data-style-preview"),
      ),
    ).toEqual(["atlas", "classic", "source", "studio"]);
  });

  it("switches the style and stores it alone through the API, keeping the theme", async () => {
    renderAt("/settings");
    const styleCards = within(await section("Appearance")).getByRole(
      "radiogroup",
      { name: "Style" },
    );
    await waitFor(() => {
      expect(api.requestsTo("GET", "/api/settings").length).toBeGreaterThan(0);
    });

    fireEvent.click(within(styleCards).getByRole("radio", { name: "Source" }));

    await waitFor(() => {
      expect(api.settings).toEqual({ themeId: "default", styleId: "source" });
    });
    expect(
      within(styleCards).getByRole<HTMLInputElement>("radio", {
        name: "Source",
      }).checked,
    ).toBe(true);
    expect(window.localStorage.getItem("lifeos.first-style")).toBe("source");
  });

  it("says when the style could not be saved, back on the earlier one", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    renderAt("/settings");
    const appearance = await section("Appearance");
    await waitFor(() => {
      expect(api.requestsTo("GET", "/api/settings").length).toBeGreaterThan(0);
    });
    api.settingsSaveFails = true;

    fireEvent.click(within(appearance).getByRole("radio", { name: "Source" }));

    expect(await within(appearance).findByRole("alert")).toHaveTextContent(
      "Couldn't save the style. It was put back.",
    );
    expect(
      within(appearance).getByRole<HTMLInputElement>("radio", {
        name: "Classic",
      }).checked,
    ).toBe(true);
  });

  it("names a stored style that is not installed", async () => {
    api.settings = { themeId: "default", styleId: "unknown-style" };
    renderAt("/settings");

    expect(
      await within(await section("Appearance")).findByText(
        /The stored style “unknown-style” is not installed here, so Atlas is shown\./,
      ),
    ).toBeInTheDocument();
  });

  it("sums the goals up and opens the goals panel", async () => {
    api.setGoals({
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 5,
      weeklyRunningKm: 20,
    });
    renderAt("/settings");
    const goals = await section("Goals");

    await waitFor(() => {
      expect(rowsOf(goals).map(([label]) => label)).toEqual([
        "Alcohol",
        "Running",
        "Gym",
        "Learning",
        "Social",
        "Weight plan",
        "Weekly weight change",
      ]);
    });
    expect(rowsOf(goals)[0]?.[1]).toContain("7 drinks");
    expect(rowsOf(goals)[1]?.[1]).toContain("20 km");

    fireEvent.click(within(goals).getByRole("button", { name: "Edit goals" }));
    expect(
      await screen.findByRole("dialog", { name: "Goals" }),
    ).toBeInTheDocument();
  });

  it("shows Garmin as not set up, with the configured interval and no sync possible", async () => {
    api.garmin.status = { ...UNCONFIGURED_STATUS, syncIntervalMinutes: 0 };
    renderAt("/settings");
    const garmin = await section("Garmin");

    await waitFor(() => {
      expect(rowsOf(garmin)).toEqual([
        ["Connection", "Not set up: no Garmin key on the server"],
        ["Last sync", "Garmin not set up"],
        ["Automatic sync", "Off"],
      ]);
    });
    expect(
      within(garmin).getByRole("button", { name: "Sync now" }),
    ).toBeDisabled();
  });

  it("shows the key, its expiry, the last sync and the interval, and starts a sync", async () => {
    const lastSync = garminSync(4, {
      startedAt: "2026-11-18T10:39:40.000Z",
      finishedAt: "2026-11-18T10:40:00.000Z",
    });
    api.garmin.status = {
      configured: true,
      keyExpiresOn: "2027-01-12",
      keyDaysLeft: 55,
      state: "idle",
      running: null,
      lastSync,
      lastSuccessAt: lastSync.finishedAt,
      syncIntervalMinutes: 180,
    };
    renderAt("/settings");
    const garmin = await section("Garmin");

    await waitFor(() => {
      expect(rowsOf(garmin)).toEqual([
        ["Connection", "Key set on the server"],
        ["Key", "Expires on 12 Jan 2027"],
        ["Last sync", "Synced 20 min ago"],
        ["Automatic sync", "Every 3 hours"],
      ]);
    });

    fireEvent.click(within(garmin).getByRole("button", { name: "Sync now" }));
    await waitFor(() => {
      expect(api.requestsTo("POST", "/api/garmin/sync")).toHaveLength(1);
    });
  });

  it("shows the profile and opens the profile panel", async () => {
    api.profile = {
      displayName: "Loïc",
      birthDate: "1990-04-12",
      heightCm: 183,
      age: 36,
      photoUrl: "/api/profile/photos/2",
    };
    renderAt("/settings");
    const profile = await section("Profile");

    expect(
      await within(profile).findByText("36 years old"),
    ).toBeInTheDocument();
    expect(within(profile).getByText("Loïc")).toBeInTheDocument();
    expect(profile.querySelector("img")).toHaveAttribute(
      "src",
      "/api/profile/photos/2",
    );

    fireEvent.click(
      within(profile).getByRole("button", { name: "Edit profile" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Profile" }),
    ).toBeInTheDocument();
  });
});

describe('the "About" section of Settings', () => {
  it("shows the version, its date and commit, the database, the time zone and the last backup", async () => {
    renderAt("/settings");
    const about = await section("About");

    await waitFor(() => {
      expect(rowsOf(about)).toEqual([
        ["Version", "0.1.0"],
        ["Released", "17 Nov 2026"],
        ["Build commit", "0123456"],
        [
          "Database",
          "20261120190000_files_quick_access · 17 migrations applied",
        ],
        ["Server time zone", "Europe/Brussels"],
        ["Last backup", "18 Nov 2026, 03:30 · 3.1 MB · daily"],
      ]);
    });
    expect(within(about).getByText("0123456")).toHaveAttribute(
      "title",
      "0123456789abcdef0123456789abcdef01234567",
    );
    expect(within(about).queryByRole("alert")).toBeNull();
  });

  it("warns when the last backup is more than 36 hours old", async () => {
    api.about = { ...api.about, backupStale: true };
    renderAt("/settings");
    const about = await section("About");

    expect(await within(about).findByRole("alert")).toHaveTextContent(
      "The last backup is more than 36 hours old. Check the backup service on the server.",
    );
  });

  it("says that a development build has no release and that no backup exists yet", async () => {
    api.about = {
      ...api.about,
      version: "0.0.0",
      releaseDate: null,
      commit: null,
      migration: { latest: null, applied: 0 },
      lastBackup: null,
      backupStale: true,
    };
    renderAt("/settings");
    const about = await section("About");

    expect(await within(about).findByRole("alert")).toHaveTextContent(
      "No backup has been taken yet. Take one on the server as the runbook explains.",
    );
    expect(rowsOf(about)).toEqual([
      ["Version", "0.0.0"],
      ["Released", "Development build"],
      ["Build commit", "Development build"],
      ["Database", "No migration applied"],
      ["Server time zone", "Europe/Brussels"],
      ["Last backup", "No backup yet"],
    ]);
  });

  it("says when the server does not answer", async () => {
    api.aboutUnavailable = true;
    renderAt("/settings");
    const about = await section("About");

    expect(
      await within(about).findByText(
        "The server did not answer. Try again later.",
      ),
    ).toBeInTheDocument();
  });
});

describe("the account menu of the top bar", () => {
  it("shows the display name and the initial, then the photo once there is one", async () => {
    renderAt("/");
    const chip = await accountChip();

    expect(chip).toHaveTextContent("LLoïc");
    expect(chip.querySelector("img")).toBeNull();
  });

  it("shows the photo of the profile", async () => {
    api.profile = { ...api.profile, photoUrl: "/api/profile/photos/5" };
    renderAt("/");

    await waitFor(async () => {
      expect((await accountChip()).querySelector("img")).toHaveAttribute(
        "src",
        "/api/profile/photos/5",
      );
    });
  });

  it("leads to the Settings page", async () => {
    const router = renderAt("/");
    fireEvent.click(await accountChip());

    fireEvent.click(screen.getByRole("menuitem", { name: "Settings" }));

    expect(router.state.location.pathname).toBe("/settings");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Settings" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("switches the theme from any page through its chooser and stores it", async () => {
    renderAt("/areas/sleep");
    fireEvent.click(await accountChip());
    const menu = screen.getByRole("menu", { name: "Account" });

    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Theme: Default" }),
    );
    const themes = screen.getByRole("radiogroup", { name: "Theme" });
    expect(
      within(themes).getByRole("radio", { name: /^Default$/ }),
    ).toBeChecked();
    fireEvent.click(
      within(themes).getByRole("radio", { name: /Default Dark/ }),
    );

    expect(document.documentElement.dataset["theme"]).toBe("default-dark");
    await waitFor(() => {
      expect(api.settings).toEqual({
        themeId: "default-dark",
        styleId: "classic",
      });
    });
    fireEvent.keyDown(screen.getByRole("group", { name: "Theme" }), {
      key: "Escape",
    });
    expect(
      screen.getByRole("menuitem", { name: "Theme: Default Dark" }),
    ).toBeInTheDocument();
  });

  it("switches the style from any page through its chooser, stores it alone and keeps the theme", async () => {
    api.settings = { themeId: "default-dark", styleId: "classic" };
    renderAt("/areas/sleep");
    fireEvent.click(await accountChip());

    fireEvent.click(screen.getByRole("menuitem", { name: "Style: Classic" }));
    fireEvent.click(screen.getByRole("radio", { name: /Source/ }));

    await waitFor(() => {
      expect(api.settings).toEqual({
        themeId: "default-dark",
        styleId: "source",
      });
    });
    expect(
      api.requests
        .filter((request) => request.method === "PUT")
        .map((request) => request.body),
    ).toEqual([{ styleId: "source" }]);
    expect(document.documentElement.dataset["theme"]).toBe("default-dark");
  });

  it("shows the same style thumbnails in its chooser as in Settings, Atlas with its hexagon and map", async () => {
    renderAt("/settings");
    const settingsCards = within(await section("Appearance")).getByRole(
      "radiogroup",
      { name: "Style" },
    );
    fireEvent.click(await accountChip());
    fireEvent.click(screen.getByRole("menuitem", { name: /^Style: / }));
    const menuCards = within(
      screen.getByRole("group", { name: "Style" }),
    ).getByRole("radiogroup", { name: "Style" });

    for (const cards of [settingsCards, menuCards]) {
      expect(
        [...cards.querySelectorAll("[data-style-preview]")].map((preview) =>
          preview.getAttribute("data-style-preview"),
        ),
      ).toEqual(["atlas", "classic", "source", "studio"]);
      const atlas = cards.querySelector('[data-style-preview="atlas"]');
      expect(atlas?.querySelector('[data-shape="hexagon"]')).not.toBeNull();
      expect(atlas?.querySelector('[data-part="map"]')).not.toBeNull();
    }
    const previewsOf = (cards: HTMLElement): string[] =>
      [...cards.querySelectorAll("[data-style-preview]")].map(
        (preview) => preview.outerHTML,
      );
    expect(previewsOf(menuCards)).toEqual(previewsOf(settingsCards));
  });

  it("stays on the avatar alone on a narrow screen, and still opens", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderAt("/");

    fireEvent.click(await accountChip());

    expect(screen.getByRole("menu", { name: "Account" })).toBeInTheDocument();
  });
});

describe("the profile panel", () => {
  it("opens from Edit profile on the name, with no age without a birth date", async () => {
    renderAt("/");
    const panel = await openProfilePanel();

    expect(within(panel).getByLabelText("Display name")).toHaveValue("Loïc");
    expect(within(panel).getByLabelText("Display name")).toHaveFocus();
    expect(within(panel).getByLabelText("Birth date")).toHaveValue("");
    expect(within(panel).getByLabelText("Height")).toHaveValue("");
    expect(within(panel).getByTestId("profile-age")).toHaveTextContent(
      "Shown once a birth date is set",
    );
    expect(
      within(panel).getByText("Changes save automatically"),
    ).toBeInTheDocument();
  });

  it("saves the name, the birth date and the height, shows the age and renames the top bar", async () => {
    api.profileAgeOnSave = 36;
    renderAt("/");
    const panel = await openProfilePanel();

    fireEvent.change(within(panel).getByLabelText("Display name"), {
      target: { value: "Loïc H." },
    });
    fireEvent.change(within(panel).getByLabelText("Birth date"), {
      target: { value: "1990-04-12" },
    });
    fireEvent.change(within(panel).getByLabelText("Height"), {
      target: { value: "183" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(api.profile).toMatchObject({
        displayName: "Loïc H.",
        birthDate: "1990-04-12",
        heightCm: 183,
      });
    });
    expect(api.requestsTo("PUT", "/api/profile").at(-1)?.body).toEqual({
      displayName: "Loïc H.",
      birthDate: "1990-04-12",
      heightCm: 183,
    });
    expect(
      await screen.findByRole("button", { name: "Account: Loïc H." }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Profile" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Account: Loïc H." }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit profile" }));
    expect(
      await within(
        await screen.findByRole("dialog", { name: "Profile" }),
      ).findByText("36 years old"),
    ).toBeInTheDocument();
  });

  it("reloads the achievements after a save, since the birthday feeds one", async () => {
    renderAt("/milestones/achievements");
    await waitFor(() => {
      expect(
        api.requestsTo("GET", "/api/milestones/achievements"),
      ).toHaveLength(1);
    });
    const panel = await openProfilePanel();

    fireEvent.change(within(panel).getByLabelText("Birth date"), {
      target: { value: "1990-04-12" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(
        api.requestsTo("GET", "/api/milestones/achievements").length,
      ).toBeGreaterThan(1);
    });
  });

  it("holds back a blank name, a birth date in the future and a height out of range", async () => {
    renderAt("/");
    const panel = await openProfilePanel();

    fireEvent.change(within(panel).getByLabelText("Display name"), {
      target: { value: " " },
    });
    fireEvent.change(within(panel).getByLabelText("Birth date"), {
      target: { value: "2026-11-19" },
    });
    fireEvent.change(within(panel).getByLabelText("Height"), {
      target: { value: "30" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    expect(api.requestsTo("PUT", "/api/profile")).toHaveLength(0);
    fireEvent.click(await accountChip());
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit profile" }));
    const reopened = await screen.findByRole("dialog", { name: "Profile" });
    expect(within(reopened).getByText("Enter a name")).toBeInTheDocument();
    expect(
      within(reopened).getByText("Must be today or earlier"),
    ).toBeInTheDocument();
    expect(
      within(reopened).getByText("Between 50 and 260 cm"),
    ).toBeInTheDocument();
  });

  it("refuses letters in the height and more than three digits", async () => {
    renderAt("/");
    const panel = await openProfilePanel();
    const height = within(panel).getByLabelText("Height");

    fireEvent.change(height, { target: { value: "18a" } });
    expect(height).toHaveValue("");
    fireEvent.change(height, { target: { value: "183" } });
    fireEvent.change(height, { target: { value: "1834" } });
    expect(height).toHaveValue("183");
  });
});
