import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import {
  BADGE_GAIN,
  BONUS_GAIN,
  HISTORY_GAINS,
  MISSION_GAIN,
} from "../../../test/reward-fixtures";
import { createDataClient, DataProvider } from "../../data";
import { queryKeys } from "../../data/queries/query-keys";
import { defaultScale, mediaQueriesOf } from "../../style";
import { FINISHED_AT, REVEALED_AT } from "./chest-timeline";
import { RewardsProvider } from "./RewardsProvider";

const mediaQueries = mediaQueriesOf(defaultScale.breakpointsPx);

let api: FakeApi;
let reloadMilestones: () => Promise<void> = () => Promise.resolve();

function preferReducedMotion(reduced: boolean): void {
  const widthQueries = window.matchMedia.bind(window);
  window.matchMedia = (query: string): MediaQueryList =>
    query === mediaQueries.reducedMotion
      ? ({
          matches: reduced,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        } as unknown as MediaQueryList)
      : widthQueries(query);
}

function Page({ pageKey }: { pageKey: string }): ReactElement {
  return (
    <RewardsProvider pageKey={pageKey}>
      <p>The page</p>
    </RewardsProvider>
  );
}

function renderPage(pageKey = "/"): (nextPageKey: string) => void {
  const client = createDataClient({ retries: 0 });
  reloadMilestones = () =>
    client.invalidateQueries({ queryKey: queryKeys.allMilestones });
  const { rerender } = render(
    <DataProvider client={client}>
      <Page pageKey={pageKey} />
    </DataProvider>,
  );
  return (nextPageKey) => {
    rerender(
      <DataProvider client={client}>
        <Page pageKey={nextPageKey} />
      </DataProvider>,
    );
  };
}

async function settle(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

async function advance(milliseconds: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
}

function shownBodies(): unknown[] {
  return api
    .requestsTo("POST", "/api/milestones/gains/shown")
    .map((request) => request.body);
}

function dialog(): HTMLElement {
  return screen.getByRole("dialog", { name: "Reward" });
}

beforeEach(() => {
  vi.useFakeTimers();
  api = new FakeApi("2026-11-11");
  api.install();
  preferReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("RewardsProvider", () => {
  it("shows nothing over the page when nothing was earned", async () => {
    renderPage();
    await settle();

    expect(screen.getByText("The page")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(shownBodies()).toEqual([]);
  });

  it("opens a chest over the page for a tier unlocked, then shows the badge and counts the coins", async () => {
    api.gains = { balance: 180, history: null, gains: [BADGE_GAIN] };
    renderPage();
    await settle();

    expect(screen.getByText("The page")).toBeInTheDocument();
    expect(
      within(dialog()).getByRole("img", { name: "A chest opening" }),
    ).toHaveAttribute("data-frame", "0");
    expect(dialog()).toHaveAttribute("data-revealed", "false");

    await advance(REVEALED_AT - 60);
    expect(
      within(dialog()).getByRole("img", { name: "A chest opening" }),
    ).toHaveAttribute("data-frame", "4");

    await advance(100);
    expect(dialog()).toHaveAttribute("data-revealed", "true");
    expect(
      within(dialog()).getByRole("img", { name: "An open chest" }),
    ).toBeInTheDocument();
    expect(
      within(dialog()).getByRole("img", {
        name: "Distance run, 300 km, Gold",
      }),
    ).toHaveAttribute("data-tier", "gold");
    expect(
      within(dialog()).getByText("Gold badge unlocked"),
    ).toBeInTheDocument();
    expect(
      within(dialog()).getByRole("heading", { name: "Distance run, 300 km" }),
    ).toBeInTheDocument();

    await advance(FINISHED_AT);
    expect(within(dialog()).getByText("+50 coins")).toBeInTheDocument();
    expect(within(dialog()).getByText("Balance 180")).toBeInTheDocument();
    expect(shownBodies()).toEqual([{ ids: [7], history: false }]);
  });

  it("counts the coins up into the balance", async () => {
    api.gains = { balance: 180, history: null, gains: [BADGE_GAIN] };
    renderPage();
    await settle();

    await advance(REVEALED_AT + 20);
    const early = within(dialog()).getByText(/^Balance /).textContent;
    await advance(350);
    const midway = within(dialog()).getByText(/^Balance /).textContent;
    await advance(FINISHED_AT);

    expect(early).not.toBe("Balance 180");
    expect(midway).not.toBe(early);
    expect(within(dialog()).getByText("Balance 180")).toBeInTheDocument();
  });

  it("stays on the last card until Done, then closes for good", async () => {
    api.gains = { balance: 10, history: null, gains: [MISSION_GAIN] };
    renderPage();
    await settle();
    await advance(FINISHED_AT + 5000);

    expect(
      within(dialog()).getByText("Daily mission complete"),
    ).toBeInTheDocument();
    expect(within(dialog()).queryByRole("button", { name: "Skip" })).toBeNull();

    fireEvent.click(within(dialog()).getByRole("button", { name: "Done" }));
    await settle();
    await reloadMilestones();
    await settle();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(shownBodies()).toEqual([{ ids: [8], history: false }]);
    expect(api.gains.gains).toEqual([]);
  });

  it("queues several gains and plays them one after another, each once", async () => {
    api.gains = {
      balance: 85,
      history: null,
      gains: [BADGE_GAIN, MISSION_GAIN, BONUS_GAIN],
    };
    renderPage();
    await settle();

    expect(within(dialog()).getByText("1 of 3")).toBeInTheDocument();
    await advance(FINISHED_AT + 50);
    expect(within(dialog()).getByText("2 of 3")).toBeInTheDocument();
    expect(
      within(dialog()).getByRole("img", { name: "A chest opening" }),
    ).toHaveAttribute("data-frame", "0");
    await advance(FINISHED_AT + 50);
    expect(within(dialog()).getByText("3 of 3")).toBeInTheDocument();
    await advance(FINISHED_AT + 50);

    expect(within(dialog()).getByText("Bonus")).toBeInTheDocument();
    expect(within(dialog()).getByText("Balance 85")).toBeInTheDocument();
    expect(shownBodies()).toEqual([
      { ids: [7], history: false },
      { ids: [8], history: false },
      { ids: [9], history: false },
    ]);
  });

  it("ends the queue on Skip and keeps everything", async () => {
    api.gains = {
      balance: 85,
      history: null,
      gains: [BADGE_GAIN, MISSION_GAIN, BONUS_GAIN],
    };
    renderPage();
    await settle();

    fireEvent.click(within(dialog()).getByRole("button", { name: "Skip" }));
    await settle();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(shownBodies()).toEqual([
      { ids: [7], history: false },
      { ids: [8, 9], history: false },
    ]);
    expect(api.gains).toEqual({ balance: 85, history: null, gains: [] });
  });

  it("skips on Escape", async () => {
    api.gains = {
      balance: 60,
      history: null,
      gains: [BADGE_GAIN, MISSION_GAIN],
    };
    renderPage();
    await settle();

    fireEvent.keyDown(document, { key: "Escape" });
    await settle();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.gains.gains).toEqual([]);
  });

  it("shows the history in one card, once", async () => {
    api.gains = HISTORY_GAINS;
    const navigate = renderPage();
    await settle();
    await advance(FINISHED_AT);

    expect(
      within(dialog()).getByRole("heading", {
        name: "From your history: 139 badges, 3,960 coins",
      }),
    ).toBeInTheDocument();
    expect(within(dialog()).getByText("+3,960 coins")).toBeInTheDocument();
    expect(within(dialog()).getByText("Balance 3,960")).toBeInTheDocument();
    expect(shownBodies()).toEqual([{ ids: [], history: true }]);

    fireEvent.click(within(dialog()).getByRole("button", { name: "Done" }));
    navigate("/milestones/character");
    await settle();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.gains.history).toBeNull();
    expect(shownBodies()).toHaveLength(1);
  });

  it("plays the history first, then the gains", async () => {
    api.gains = { ...HISTORY_GAINS, balance: 3970, gains: [MISSION_GAIN] };
    renderPage();
    await settle();

    expect(within(dialog()).getByText("1 of 2")).toBeInTheDocument();
    await advance(FINISHED_AT + 50);
    await advance(FINISHED_AT);

    expect(
      within(dialog()).getByRole("heading", { name: "30 push-ups" }),
    ).toBeInTheDocument();
    expect(within(dialog()).getByText("Balance 3,970")).toBeInTheDocument();
  });

  it("plays a gain as soon as it exists after a save, over the current page", async () => {
    renderPage();
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();

    api.gains = { balance: 10, history: null, gains: [MISSION_GAIN] };
    await act(async () => {
      await reloadMilestones();
    });
    await settle();

    expect(
      within(dialog()).getByRole("img", { name: "A chest opening" }),
    ).toBeInTheDocument();
    expect(screen.getByText("The page")).toBeInTheDocument();
  });

  it("adds a gain earned meanwhile to the end of the queue", async () => {
    api.gains = { balance: 50, history: null, gains: [BADGE_GAIN] };
    renderPage();
    await settle();

    api.gains = { balance: 60, history: null, gains: [MISSION_GAIN] };
    await act(async () => {
      await reloadMilestones();
    });
    await settle();

    expect(within(dialog()).getByText("1 of 2")).toBeInTheDocument();
    await advance(FINISHED_AT + 50);
    await advance(FINISHED_AT);
    expect(
      within(dialog()).getByRole("heading", { name: "30 push-ups" }),
    ).toBeInTheDocument();
    expect(within(dialog()).getByText("Balance 60")).toBeInTheDocument();
  });

  it("plays what is left when another page is shown", async () => {
    const navigate = renderPage("/");
    await settle();
    api.gains = { balance: 25, history: null, gains: [BONUS_GAIN] };

    navigate("/areas/gym");
    await settle();

    expect(
      within(dialog()).getByRole("img", { name: "A chest opening" }),
    ).toBeInTheDocument();
  });

  it("does not play a gain again when it could not be marked as shown", async () => {
    api.gains = { balance: 10, history: null, gains: [MISSION_GAIN] };
    const navigate = renderPage();
    await settle();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Done" }));
    api.gains = { balance: 10, history: null, gains: [MISSION_GAIN] };

    navigate("/calendar");
    await settle();

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("holds the focus while it is open", async () => {
    api.gains = {
      balance: 60,
      history: null,
      gains: [BADGE_GAIN, MISSION_GAIN],
    };
    renderPage();
    await settle();

    expect(dialog()).toHaveFocus();
    expect(dialog()).toHaveAttribute("aria-modal", "true");
  });
});

describe("RewardsProvider with reduced motion", () => {
  beforeEach(() => {
    preferReducedMotion(true);
  });

  it("shows the card at once, the chest open and the figures final", async () => {
    api.gains = { balance: 180, history: null, gains: [BADGE_GAIN] };
    renderPage();
    await settle();

    expect(dialog()).toHaveAttribute("data-revealed", "true");
    expect(
      within(dialog()).getByRole("img", { name: "An open chest" }),
    ).toHaveAttribute("data-frame", "4");
    expect(within(dialog()).getByText("+50 coins")).toBeInTheDocument();
    expect(within(dialog()).getByText("Balance 180")).toBeInTheDocument();
  });

  it("waits for Next between cards and ends on Done", async () => {
    api.gains = {
      balance: 60,
      history: null,
      gains: [BADGE_GAIN, MISSION_GAIN],
    };
    renderPage();
    await settle();
    await advance(FINISHED_AT * 3);

    expect(within(dialog()).getByText("1 of 2")).toBeInTheDocument();
    expect(within(dialog()).getByText("Balance 50")).toBeInTheDocument();
    expect(
      within(dialog()).getByRole("button", { name: "Skip" }),
    ).toBeInTheDocument();

    fireEvent.click(within(dialog()).getByRole("button", { name: "Next" }));
    await settle();

    expect(within(dialog()).getByText("2 of 2")).toBeInTheDocument();
    expect(within(dialog()).getByText("Balance 60")).toBeInTheDocument();
    expect(within(dialog()).queryByRole("button", { name: "Next" })).toBeNull();

    fireEvent.click(within(dialog()).getByRole("button", { name: "Done" }));
    await settle();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(shownBodies()).toEqual([
      { ids: [7], history: false },
      { ids: [8], history: false },
    ]);
  });
});
