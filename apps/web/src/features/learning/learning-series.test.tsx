import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { FRIENDS, THE_OFFICE } from "../../../test/fake-learning-api";
import {
  SEARCH_WAIT,
  findGroup,
  findPanel,
  group,
  groupNames,
  renderLearning,
  titles,
  type,
  watchedTheOffice,
} from "../../../test/render-learning";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { ENTER_BY_HAND } from "./BookSearch";
import { NO_SERIES } from "./SeriesLibrary";
import {
  MARK_NEXT_EPISODE,
  MARK_WATCHED,
  MARK_WATCHED_AGAIN,
} from "./SeriesPanel";
import { SERIES_SEARCH_FAILED } from "./SeriesSearch";

const TODAY = "2026-11-14";
const SEARCH_FIELD = "Search a series to add";

let api: FakeApi;

function searchField(): HTMLElement {
  return screen.getByRole("combobox", { name: SEARCH_FIELD });
}

async function openTheOffice(): Promise<{ id: number; panel: HTMLElement }> {
  const id = watchedTheOffice(api);
  renderLearning({ view: "series", panel: { kind: "series", id } });
  const panel = await findPanel("The Office");
  await within(panel).findByText("Viewing history");
  return { id, panel };
}

function episodeRows(panel: HTMLElement): HTMLElement[] {
  return within(panel)
    .getAllByRole("listitem")
    .filter((item) => item.hasAttribute("data-watched"));
}

function episodeRow(panel: HTMLElement, position: number): HTMLElement {
  const row = episodeRows(panel)[position];
  if (row === undefined) {
    throw new Error(
      `The panel lists no episode at position ${String(position)}`,
    );
  }
  return row;
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the series library", () => {
  it("groups the series by status, watching first, with cover, title and progress", async () => {
    const watching = watchedTheOffice(api);
    api.learning.addSeries(FRIENDS, "want");
    renderLearning();

    const first = await findGroup("Watching");
    expect(groupNames()).toEqual(["Watching", "Want to watch"]);
    expect(titles(first)).toEqual(["The Office"]);
    expect(first).toHaveTextContent("S1 · E2 of 6");
    expect(first).toHaveTextContent("2 of 53 episodes");
    expect(
      within(first).getByRole("img", { name: "Cover of The Office" }),
    ).toHaveAttribute("src", `/api/learning/covers/${String(watching)}`);
    expect(titles(group("Want to watch"))).toEqual(["Friends"]);
    expect(group("Want to watch")).toHaveTextContent("0 of 48 episodes");
  });

  it("counts distinct episodes, never viewings, in the library", async () => {
    const id = watchedTheOffice(api);
    api.learning.watch(id, 1, 1, "2026-11-12");
    api.learning.watch(id, 1, 1, "2026-11-13");
    renderLearning();

    const watching = await findGroup("Watching");
    expect(watching).toHaveTextContent("S1 · E1 of 6");
    expect(watching).toHaveTextContent("2 of 53 episodes");
    expect(watching).not.toHaveTextContent("viewing");
  });

  it("marks the next episode watched from the library", async () => {
    watchedTheOffice(api);
    renderLearning();

    fireEvent.click(
      await screen.findByRole("button", { name: "Mark S1 E3 watched" }),
    );

    expect(
      await screen.findByRole("button", { name: "Mark S1 E4 watched" }),
    ).toBeInTheDocument();
    expect(group("Watching")).toHaveTextContent("S1 · E3 of 6");
  });

  it("invites to search when the library is empty", async () => {
    renderLearning();
    expect(await screen.findByText(NO_SERIES)).toBeInTheDocument();
  });

  it("is a list with small covers on a narrow screen", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    watchedTheOffice(api);
    renderLearning();

    const [tile] = within(await findGroup("Watching")).getAllByRole("article");
    expect(tile).toHaveAttribute("data-layout", "row");
    expect(
      within(tile ?? document.body).getByRole("img").parentElement,
    ).toHaveAttribute("data-size", "sm");
  });
});

describe("searching a series", () => {
  it("lists the shows matching a part of the name, with years and broadcaster", async () => {
    renderLearning();
    type(searchField(), "off");

    const options = await screen.findAllByRole("option", {}, SEARCH_WAIT);
    expect(options.map((option) => option.textContent)).toEqual([
      "The Office2005–2013 · NBC",
      "The Office2001–2003 · BBC Two",
    ]);
  });

  it("waits for a pause in the typing before asking the API", async () => {
    renderLearning();
    type(searchField(), "of");
    type(searchField(), "off");
    type(searchField(), "offi");

    expect(screen.getByRole("status")).toHaveTextContent("Searching…");
    await screen.findAllByRole("option", {}, SEARCH_WAIT);
    expect(
      api
        .requestsTo("GET", "/api/learning/series/search")
        .map((request) => request.query),
    ).toEqual(["q=offi"]);
  });

  it("does not search a single character", () => {
    renderLearning();
    type(searchField(), "o");
    expect(searchField()).toHaveAttribute("aria-expanded", "false");
  });

  it("adds the chosen series with its episodes and opens it", async () => {
    const rendered = renderLearning();
    type(searchField(), "friends");
    fireEvent.click(await screen.findByRole("option", {}, SEARCH_WAIT));

    const panel = await findPanel("Friends");
    expect(panel).toHaveTextContent("1994–2004 · NBC");
    expect(panel).toHaveTextContent("0 of 48 episodes");
    expect(api.requestsTo("POST", "/api/learning/series").at(-1)?.body).toEqual(
      { tvmazeId: 431 },
    );
    expect(titles(await findGroup("Want to watch"))).toEqual(["Friends"]);
    expect(rendered.location().panel).toMatchObject({ kind: "series" });
  });

  it("marks a series already in the library and does not add it twice", async () => {
    api.learning.addSeries(THE_OFFICE);
    renderLearning();
    type(searchField(), "office");

    const [added] = await screen.findAllByRole("option", {}, SEARCH_WAIT);
    expect(added).toHaveTextContent("In your library");
    fireEvent.click(added ?? document.body);
    expect(api.requestsTo("POST", "/api/learning/series")).toHaveLength(0);
  });

  it("says that the catalog cannot be reached, offers to try again and keeps the library", async () => {
    watchedTheOffice(api);
    api.learning.catalogDown = true;
    renderLearning();
    type(searchField(), "friends");

    expect(await screen.findByRole("alert", {}, SEARCH_WAIT)).toHaveTextContent(
      SERIES_SEARCH_FAILED,
    );
    expect(titles(group("Watching"))).toEqual(["The Office"]);
    expect(
      screen.queryByRole("button", { name: ENTER_BY_HAND }),
    ).not.toBeInTheDocument();

    api.learning.catalogDown = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("option", {}, SEARCH_WAIT),
    ).toHaveTextContent("Friends");
  });
});

describe("the series panel", () => {
  it("shows the seasons with their episodes and watched marks, and the viewing history with languages", async () => {
    const id = watchedTheOffice(api);
    api.learning.watch(id, 1, 1, "2026-11-12");
    renderLearning({ view: "series", panel: { kind: "series", id } });

    const panel = await findPanel("The Office");
    await within(panel).findByText("Viewing history");
    expect(panel).toHaveTextContent("2005–2013 · NBC");
    expect(panel).toHaveTextContent("Season 12 of 6 episodes");
    expect(panel).toHaveTextContent("Season 20 of 22 episodes");
    const episodes = within(panel)
      .getAllByRole("listitem")
      .filter((item) => item.hasAttribute("data-watched"));
    expect(episodes[0]).toHaveTextContent("E1Episode 1.1Watched 2 times");
    expect(episodes[1]).toHaveTextContent("E2Episode 1.2Watched");
    expect(episodes[2]).toHaveAttribute("data-watched", "false");
    expect(panel).toHaveTextContent("Viewing history3 viewings");
    expect(panel).toHaveTextContent(
      "11 Nov 2026S1 E2 · Episode 1.2English, French subtitles",
    );
  });

  it("marks the next episode watched with the languages of the previous viewing", async () => {
    const { id, panel } = await openTheOffice();

    expect(panel).toHaveTextContent("Next episodeS1 E3 · Episode 1.3");
    expect(
      within(panel).getByRole("radio", { name: "French subtitles" }),
    ).toBeChecked();
    fireEvent.click(
      within(panel).getByRole("button", { name: MARK_NEXT_EPISODE }),
    );

    await waitFor(() => {
      expect(panel).toHaveTextContent("Next episodeS1 E4 · Episode 1.4");
    });
    expect(
      api
        .requestsTo("POST", `/api/learning/series/${String(id)}/viewings/next`)
        .at(-1)?.body,
    ).toEqual({ audioLanguage: "english", subtitles: "french" });
    expect(panel).toHaveTextContent("S1 · E3 of 6");
    expect(panel).toHaveTextContent("3 of 53 episodes");
  });

  it("records the chosen audio and subtitles", async () => {
    const { panel } = await openTheOffice();

    fireEvent.click(within(panel).getByRole("radio", { name: "French audio" }));
    fireEvent.click(within(panel).getByRole("radio", { name: "No subtitles" }));
    fireEvent.click(
      within(panel).getByRole("button", { name: MARK_NEXT_EPISODE }),
    );

    expect(
      await within(panel).findByText("French, no subtitles"),
    ).toBeInTheDocument();
  });

  it("adds a viewing of an episode already watched: a rewatch counts", async () => {
    const { panel } = await openTheOffice();
    const pilot = episodeRow(panel, 0);
    expect(pilot).toHaveTextContent("E1Episode 1.1Watched");

    fireEvent.click(
      within(pilot).getByRole("button", { name: MARK_WATCHED_AGAIN }),
    );

    expect(
      await within(panel).findByText("Watched 2 times"),
    ).toBeInTheDocument();
    expect(
      within(episodeRow(panel, 0)).getByRole("button", {
        name: MARK_WATCHED_AGAIN,
      }),
    ).toBeInTheDocument();
    expect(panel).toHaveTextContent("Viewing history3 viewings");
    expect(panel).toHaveTextContent("2 of 53 episodes");
    expect(panel).toHaveTextContent("Next episodeS1 E2 · Episode 1.2");
  });

  it("marks an episode watched with a check control named Mark watched, not with a plus", async () => {
    const { id, panel } = await openTheOffice();
    const third = episodeRow(panel, 2);
    const control = within(third).getByRole("button", { name: MARK_WATCHED });

    expect(control).toHaveAttribute("title", MARK_WATCHED);
    expect(control).toHaveAccessibleDescription("Episode 1.3");
    expect(third).not.toHaveTextContent("Watched");
    expect(
      within(third)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["+ Word", ""]);

    fireEvent.click(control);

    await waitFor(() => {
      expect(episodeRows(panel)[2]).toHaveTextContent("E3Episode 1.3Watched");
    });
    const again = within(episodeRow(panel, 2)).getByRole("button", {
      name: MARK_WATCHED_AGAIN,
    });
    expect(again).toHaveAttribute("title", MARK_WATCHED_AGAIN);
    expect(again).toHaveAccessibleDescription("Episode 1.3");
    expect(
      within(episodeRow(panel, 2)).queryByRole("button", {
        name: MARK_WATCHED,
      }),
    ).not.toBeInTheDocument();
    expect(MARK_WATCHED_AGAIN).toBe("Mark watched again");
    expect(
      api
        .requestsTo("POST", `/api/learning/series/${String(id)}/viewings`)
        .at(-1)?.body,
    ).toMatchObject({ episodeId: api.learning.episodeId(id, 1, 3) });
  });

  it("edits a viewing: day, episode and languages", async () => {
    const { id, panel } = await openTheOffice();
    const target = api.learning
      .seriesDetail(id)
      .seasons[0]?.episodes.find((episode) => episode.number === 5);

    fireEvent.click(
      within(panel).getByRole("button", {
        name: "Edit the viewing of S1 E2 on 11 Nov 2026",
      }),
    );
    fireEvent.change(within(panel).getByLabelText("Day of the viewing"), {
      target: { value: "2026-11-09" },
    });
    fireEvent.change(
      within(panel).getByRole("combobox", { name: "Episode watched" }),
      { target: { value: String(target?.id) } },
    );
    fireEvent.click(
      within(panel)
        .getByRole("radiogroup", { name: "Subtitles of this viewing" })
        .querySelector('[aria-label="No subtitles"]') ?? panel,
    );
    fireEvent.click(
      within(panel).getByRole("button", { name: "Save viewing" }),
    );

    await waitFor(() => {
      expect(
        within(panel).queryByRole("button", { name: "Save viewing" }),
      ).not.toBeInTheDocument();
    });
    expect(panel).toHaveTextContent(
      "9 Nov 2026S1 E5 · Episode 1.5English, no subtitles",
    );
  });

  it("deletes a viewing", async () => {
    const { panel } = await openTheOffice();

    fireEvent.click(
      within(panel).getByRole("button", {
        name: "Delete the viewing of S1 E2 on 11 Nov 2026",
      }),
    );

    await waitFor(() => {
      expect(panel).toHaveTextContent("Viewing history1 viewing");
    });
    expect(panel).toHaveTextContent("Next episodeS1 E2 · Episode 1.2");
  });

  it("changes the status", async () => {
    const { panel } = await openTheOffice();

    fireEvent.click(
      within(panel).getByRole("button", { name: "Status: Watching" }),
    );
    fireEvent.click(within(panel).getByRole("option", { name: "Finished" }));

    expect(
      await within(panel).findByRole("button", { name: "Status: Finished" }),
    ).toBeInTheDocument();
    expect(titles(await findGroup("Finished"))).toEqual(["The Office"]);
  });

  it("refreshes the episodes on demand and credits TVmaze", async () => {
    const { panel } = await openTheOffice();

    expect(within(panel).getByRole("link", { name: "TVmaze" })).toHaveAttribute(
      "href",
      "https://www.tvmaze.com/shows/526",
    );
    expect(panel).toHaveTextContent("Episodes refreshed on 14 Nov 2026");
    fireEvent.click(
      within(panel).getByRole("button", { name: "Refresh episodes" }),
    );

    await waitFor(() => {
      expect(panel).toHaveTextContent("Episodes refreshed on 20 Nov 2026");
    });
    expect(panel).toHaveTextContent("Viewing history2 viewings");
  });

  it("says when a refresh cannot reach the catalog and keeps everything", async () => {
    const { panel } = await openTheOffice();
    api.learning.catalogDown = true;

    fireEvent.click(
      within(panel).getByRole("button", { name: "Refresh episodes" }),
    );

    expect(
      await within(panel).findByText(
        "The episodes couldn't be refreshed. The catalog can't be reached right now.",
      ),
    ).toBeInTheDocument();
    expect(panel).toHaveTextContent("Viewing history2 viewings");
  });

  it("removes the series after a confirmation that names its viewings", async () => {
    const id = watchedTheOffice(api);
    const rendered = renderLearning({
      view: "series",
      panel: { kind: "series", id },
    });
    const panel = await findPanel("The Office");
    await within(panel).findByText("Viewing history");

    fireEvent.click(
      within(panel).getByRole("button", { name: "Remove series" }),
    );
    expect(within(panel).getByRole("alert")).toHaveTextContent(
      'Remove "The Office" and its 2 viewings?',
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Cancel" }));
    expect(api.learning.seriesCount()).toBe(1);

    fireEvent.click(
      within(panel).getByRole("button", { name: "Remove series" }),
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Remove" }));

    expect(await screen.findByText(NO_SERIES)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.learning.seriesCount()).toBe(0);
    expect(rendered.location().panel).toBeNull();
  });
});
