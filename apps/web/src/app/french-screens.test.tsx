import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UpdatesResponse } from "@lifeos/contracts";
import { AppProviders } from "../../test/app-providers";
import { FakeApi } from "../../test/fake-api";
import { NO_UPDATER } from "../../test/fake-updates-api";
import { frenchName } from "../../test/french-name";
import { leftoverEnglishIn } from "../../test/leftover-english";
import { createDataClient } from "../data";
import {
  SAMPLE_OLDER_RELEASE,
  SAMPLE_RELEASE,
  SUCCEEDED_OPERATION,
} from "../features/updates/update-samples";
import { appRoutes } from "./routes";

const TODAY = "2026-11-18";

const READABLE: UpdatesResponse = {
  ...NO_UPDATER,
  updaterStatus: "reachable",
  releases: [
    { ...SAMPLE_RELEASE, notes: "", title: "" },
    { ...SAMPLE_OLDER_RELEASE, notes: "", title: "" },
  ],
  releasesState: {
    status: "readable",
    detail: null,
    checkedAt: "2026-11-18T10:00:00.000Z",
  },
  releasesToken: { set: true, expiresOn: "2027-11-26" },
  lastOperation: SUCCEEDED_OPERATION,
};

let api: FakeApi;

function renderInFrenchAt(path: string): void {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders
      client={createDataClient({ retries: 0 })}
      initialLanguage="fr"
    >
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

const page = (): HTMLElement => document.body;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-18T12:00:00+01:00"),
  });
  api = new FakeApi(TODAY);
  api.language = "fr";
  api.install();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the frame and Settings in French", () => {
  it("leave no English in the sidebar, the top bar and the sections of Settings", async () => {
    renderInFrenchAt("/settings");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Réglages" }),
    ).toBeVisible();
    await screen.findByRole("button", { name: frenchName("Compte : Loïc") });
    await within(screen.getByRole("main")).findByText("Mot de passe");
    await screen.findByRole("button", { name: "Continuer" });
    await screen.findByText("Fuseau horaire du serveur");

    const sidebar = screen.getByRole("navigation", {
      name: "Navigation principale",
    });
    expect(
      within(sidebar)
        .getAllByRole("link")
        .slice(0, 5)
        .map((link) => link.textContent),
    ).toEqual(["LifeOS", "Aujourd’hui", "Routines", "Corps", "Sommeil"]);
    expect(
      within(sidebar).getByRole("link", { name: "Insights" }),
    ).toBeVisible();
    expect(
      leftoverEnglishIn(
        page(),
        api.calendar.calendars.map(({ name }) => name),
      ),
    ).toEqual([]);
  });

  it("leave no English in the account menu and the two panels it opens", async () => {
    renderInFrenchAt("/settings");
    fireEvent.click(
      await screen.findByRole("button", { name: frenchName("Compte : Loïc") }),
    );

    const menu = screen.getByRole("menu", { name: "Compte" });
    expect(leftoverEnglishIn(menu)).toEqual([]);
    fireEvent.click(
      within(menu).getByRole("menuitem", { name: "Modifier le profil" }),
    );
    const profile = await screen.findByRole("dialog", { name: "Profil" });
    await within(profile).findByLabelText("Nom affiché");
    expect(leftoverEnglishIn(profile)).toEqual([]);
    fireEvent.click(within(profile).getByRole("button", { name: "Terminé" }));

    fireEvent.click(
      screen.getByRole("button", { name: "Modifier les objectifs" }),
    );
    const goals = await screen.findByRole("dialog", { name: "Objectifs" });
    await within(goals).findByLabelText("Sorties par semaine");
    expect(leftoverEnglishIn(goals)).toEqual([]);
  });

  it("leave no English in Versions and System status", async () => {
    api.updates.updates = READABLE;
    renderInFrenchAt("/settings/versions");

    expect(await screen.findByText("Version installée")).toBeVisible();
    await screen.findByText("Préversion").catch(() => undefined);
    expect(leftoverEnglishIn(screen.getByRole("main"))).toEqual([]);

    fireEvent.click(screen.getByRole("link", { name: "État du système" }));
    expect(await screen.findByText("Base de données")).toBeVisible();
    expect(leftoverEnglishIn(screen.getByRole("main"))).toEqual([]);
  });

  it("keeps a screen of part 2 in English, inside a French frame", async () => {
    renderInFrenchAt("/routines");

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: "Routines",
    });
    expect(heading.closest('[lang="en"]')).not.toBeNull();
    expect(screen.getByRole("button", { name: "Aide" })).toBeVisible();
  });
});
