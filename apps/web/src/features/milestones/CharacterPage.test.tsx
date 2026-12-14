import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHARACTER, NEW_CHARACTER } from "../../../test/character-fixtures";
import { FakeApi } from "../../../test/fake-api";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { createDataClient, DataProvider } from "../../data";
import { CharacterPage } from "./CharacterPage";

const FULL_HD_WIDTH = 1920;
const TABLET_WIDTH = 1100;

let api: FakeApi;
const openAchievements = vi.fn();

function renderPage(): void {
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <CharacterPage onOpenAchievements={openAchievements} />
    </DataProvider>,
  );
}

function canvasOf(element: HTMLElement): HTMLCanvasElement {
  const canvas = element.querySelector("canvas");
  if (canvas === null) {
    throw new Error("The element holds no canvas");
  }
  return canvas;
}

beforeEach(() => {
  api = new FakeApi("2026-11-11");
  api.character = CHARACTER;
  api.install();
  openAchievements.mockClear();
  setViewportWidth(FULL_HD_WIDTH);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CharacterPage", () => {
  it("shows the stage, the level and the experience of the level", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Character level 12",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Character" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Milestones")).toBeInTheDocument();
    expect(
      screen.getByText("Stage 4 of 7, gathering fruit"),
    ).toBeInTheDocument();
    expect(screen.getByText("2,340 / 3,000 XP")).toBeInTheDocument();
    expect(
      screen.getByText("660 XP to Character level 13"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Experience of this level" }),
    ).toHaveAttribute("aria-valuetext", "2,340 / 3,000 XP");
    expect(
      screen.getByText("Pending: +84 XP today, +79 XP yesterday"),
    ).toBeInTheDocument();
  });

  it("draws the character large in its scene, at eight times its grid", async () => {
    renderPage();

    const character = await screen.findByRole("button", {
      name: "Your character at stage 4, gathering fruit",
    });
    const canvas = canvasOf(character);

    expect(canvas.width).toBe(64 * 8);
    expect(canvas.height).toBe(48 * 8);
  });

  it("walks while the character is pressed and rests when pressed again", async () => {
    renderPage();
    const character = await screen.findByRole("button", {
      name: "Your character at stage 4, gathering fruit",
    });

    expect(character).toHaveAttribute("data-animation", "idle");
    fireEvent.click(character);
    expect(character).toHaveAttribute("aria-pressed", "true");
    expect(character).toHaveAttribute("data-animation", "walk");
    fireEvent.click(character);
    expect(character).toHaveAttribute("data-animation", "idle");
  });

  it("lists the six traits in plain words with their figure and the next threshold", async () => {
    renderPage();

    const traits = await screen.findByRole("list", { name: "Traits" });
    const rows = within(traits).getAllByRole("listitem");

    expect(rows.map((row) => row.textContent)).toEqual([
      "Sleeplight shadows, 6 h 40 averagegone from 7 h",
      "Weightmiddle silhouette, 10.5 of 31.5 kg lostleaner from 21 kg lost",
      "Activitybrisk walk, 19 km a weekholds above 15 km",
      "Socialupright and open, 2 outings a weekholds above 1.5 a week",
      "Gymarms taking shape, 2 sessions a weekdefined from 2.5 a week",
      "Learningglasses onNo data",
    ]);
  });

  it("shows the next stage as an outline with its level", async () => {
    renderPage();

    const next = await screen.findByRole("region", { name: "Next stage" });

    expect(
      within(next).getByRole("img", { name: "Outline of stage 5" }),
    ).toBeInTheDocument();
    expect(
      within(next).getByText("First clothes and a tool"),
    ).toBeInTheDocument();
    expect(
      within(next).getByText("at level 16, 11,160 XP from here"),
    ).toBeInTheDocument();
  });

  it("lists the latest level-ups with their dates", async () => {
    renderPage();

    const levelUps = await screen.findByRole("region", { name: "Level-ups" });

    expect(
      within(levelUps)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Character level 12, and stage 4Thu 22 Oct",
      "Character level 11Wed 23 Sep",
    ]);
  });

  it("shows the latest badges with their tier and date, and the count", async () => {
    renderPage();

    const badges = await screen.findByRole("region", { name: "Latest badges" });

    expect(within(badges).getByText("23 of 350 unlocked")).toBeInTheDocument();
    expect(
      within(badges).getByRole("img", { name: "First 10 km, silver" }),
    ).toBeInTheDocument();
    expect(
      within(badges)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "First 10 kmSilver, Sun 8 Nov",
      "Kilograms lost, 10 kgGold, Thu 5 Nov",
    ]);
  });

  it('leads to every achievement from "All achievements"', async () => {
    renderPage();

    fireEvent.click(
      await screen.findByRole("button", { name: "All achievements" }),
    );

    expect(openAchievements).toHaveBeenCalledTimes(1);
  });

  it("shows the coin balance beside the level", async () => {
    renderPage();

    expect(await screen.findByLabelText("Coin balance")).toHaveTextContent(
      "1,285 coins",
    );
  });

  it("shows the missions of today with their progress and their coins", async () => {
    renderPage();
    const today = await screen.findByRole("region", {
      name: "Missions, today",
    });

    expect(
      within(today)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "30 push-ups18 of 30 push-ups+10",
      "Weight loggedDone+10",
      "An outingNot yet+10",
    ]);
    expect(within(today).getByText("1 of 3 done")).toBeInTheDocument();
    expect(within(today).getByText("All of today: +25")).toBeInTheDocument();
    expect(
      within(today).getByRole("progressbar", {
        name: "Progress of 30 push-ups",
      }),
    ).toHaveAttribute("aria-valuenow", "60");
  });

  it("shows the missions of this week and says when the bonus is earned", async () => {
    api.character = {
      ...CHARACTER,
      missions: {
        ...CHARACTER.missions,
        week: {
          ...CHARACTER.missions.week,
          bonus: { coins: 100, earned: true },
        },
      },
    };
    renderPage();
    const week = await screen.findByRole("region", {
      name: "Missions, this week",
    });

    expect(
      within(week)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "20 km run12.4 of 20 km run+40",
      "100 pages readDone+40",
      "5 nights of 7 hours2 of 5 nights of 7 hours+40",
    ]);
    expect(
      within(week).getByText("All of this week: +100, earned"),
    ).toBeInTheDocument();
  });

  it("says so when the missions have not started", async () => {
    api.character = NEW_CHARACTER;
    renderPage();
    const today = await screen.findByRole("region", {
      name: "Missions, today",
    });

    expect(within(today).getByText("No mission yet")).toBeInTheDocument();
    expect(await screen.findByLabelText("Coin balance")).toHaveTextContent(
      "0 coins",
    );
  });

  it("shows the nine categories with the highest tier reached and their counts", async () => {
    renderPage();

    const categories = await screen.findByRole("region", {
      name: "By category",
    });
    const rows = within(categories).getAllByRole("listitem");

    expect(rows.map((row) => row.textContent)).toEqual([
      "Running6 of 16",
      "Sleep0 of 16",
      "Weight0 of 16",
      "Gym0 of 16",
      "Learning0 of 16",
      "Social0 of 16",
      "Drinks0 of 16",
      "Logging0 of 16",
      "Routines0 of 16",
    ]);
    expect(
      within(categories).getByRole("img", { name: "Running, silver at best" }),
    ).toBeInTheDocument();
    expect(
      within(categories).getByRole("img", { name: "Sleep, no badge yet" }),
    ).toBeInTheDocument();
  });

  it("says so when nothing was earned yet", async () => {
    api.character = NEW_CHARACTER;
    renderPage();

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Character level 1",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("No level-up yet")).toBeInTheDocument();
    expect(screen.getByText("No badge yet")).toBeInTheDocument();
    expect(screen.queryByText(/^Pending/)).toBeNull();
    expect(screen.getAllByText("No data")).toHaveLength(5);
  });

  it("says the last stage is reached when there is none after it", async () => {
    api.character = {
      ...CHARACTER,
      stage: { stage: 7, name: "at a desk with a computer" },
      nextStage: null,
    };
    renderPage();

    expect(
      await screen.findByText("The last stage is reached"),
    ).toBeInTheDocument();
  });

  it("draws the character at five times its grid on a phone and six on a tablet", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderPage();
    const onPhone = canvasOf(
      await screen.findByRole("button", {
        name: "Your character at stage 4, gathering fruit",
      }),
    );

    expect(onPhone.width).toBe(64 * 5);
    expect(onPhone.width).toBeLessThanOrEqual(NARROW_VIEWPORT_WIDTH - 32);
  });

  it("draws the character at six times its grid between the phone and the wide layout", async () => {
    setViewportWidth(TABLET_WIDTH);
    renderPage();

    expect(
      canvasOf(
        await screen.findByRole("button", {
          name: "Your character at stage 4, gathering fruit",
        }),
      ).width,
    ).toBe(64 * 6);
  });

  it("hands the drawn files of the artwork folder to the drawings", async () => {
    api.artwork = {
      files: [
        {
          path: "character/stage-4.png",
          url: "/api/artwork/files/character/stage-4.png?v=7",
        },
      ],
    };
    renderPage();

    await screen.findByRole("heading", {
      level: 2,
      name: "Character level 12",
    });

    expect(api.requestsTo("GET", "/api/artwork")).toHaveLength(1);
  });

  it("offers to retry when the character cannot be loaded", async () => {
    api.characterUnavailable = true;
    renderPage();

    expect(
      await screen.findByText("Couldn't load the character"),
    ).toBeInTheDocument();
    api.characterUnavailable = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Character level 12",
      }),
    ).toBeInTheDocument();
  });
});
