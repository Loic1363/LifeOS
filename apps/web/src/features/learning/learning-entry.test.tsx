import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { FRIENDS } from "../../../test/fake-learning-api";
import {
  CURRENT_BOOK,
  readingBook,
  watchedTheOffice,
} from "../../../test/render-learning";
import {
  dayGroup,
  dayLine,
  findDayList,
  renderToday,
} from "../../../test/render-today";

const TODAY = "2026-11-14";
const YESTERDAY = "2026-11-13";

let api: FakeApi;

async function openPanel(): Promise<HTMLElement> {
  renderToday();
  await findDayList();
  fireEvent.click(screen.getByRole("button", { name: "Log day" }));
  const panel = screen.getByRole("dialog", { name: "Log day" });
  await within(panel).findByRole("heading", { name: "Learning" });
  return panel;
}

function learningCard(panel: HTMLElement): HTMLElement {
  const card = within(panel)
    .getByRole("heading", { name: "Learning" })
    .closest("section");
  if (card === null) {
    throw new Error("The panel has no Learning card");
  }
  return card;
}

function pageField(card: HTMLElement): HTMLElement {
  return within(card).getByRole("textbox", {
    name: `Current page of ${CURRENT_BOOK}`,
  });
}

function type(field: HTMLElement, text: string): void {
  fireEvent.change(field, { target: { value: text } });
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Learning card of the entry panel", () => {
  it("offers the next episode of each series being watched, with the usual audio and subtitles", async () => {
    watchedTheOffice(api);
    api.learning.addSeries(FRIENDS, "want");
    const card = learningCard(await openPanel());

    expect(await within(card).findByText("Next: S1 E3")).toBeInTheDocument();
    expect(card).toHaveTextContent("The Office");
    expect(card).not.toHaveTextContent("Friends");
    expect(
      within(card).getByRole("radio", { name: "English audio" }),
    ).toBeChecked();
    expect(
      within(card).getByRole("radio", { name: "French subtitles" }),
    ).toBeChecked();
  });

  it("adds the next episode to the open day with the chosen languages", async () => {
    const seriesId = watchedTheOffice(api);
    const card = learningCard(await openPanel());

    fireEvent.click(
      await within(card).findByRole("radio", { name: "No subtitles" }),
    );
    fireEvent.click(
      within(card).getByRole("button", { name: "Add S1 E3 of The Office" }),
    );

    expect(await within(card).findByText("Next: S1 E4")).toBeInTheDocument();
    expect(
      api
        .requestsTo(
          "POST",
          `/api/learning/series/${String(seriesId)}/viewings/next`,
        )
        .at(-1)?.body,
    ).toEqual({ day: TODAY, audioLanguage: "english", subtitles: "none" });
    expect(card).toHaveTextContent(
      "The Office · S1 E3 · English, no subtitles",
    );
    expect(card).toHaveTextContent("Learning1 episode");
  });

  it("removes an episode added by mistake", async () => {
    const seriesId = watchedTheOffice(api);
    api.learning.watch(seriesId, 1, 3, TODAY);
    const card = learningCard(await openPanel());

    fireEvent.click(
      await within(card).findByRole("button", {
        name: "Remove S1 E3 of The Office",
      }),
    );

    expect(await within(card).findByText("Next: S1 E3")).toBeInTheDocument();
    expect(card).not.toHaveTextContent("1 episode");
  });

  it("adds a word on an episode of the day, with the day of the panel", async () => {
    const seriesId = watchedTheOffice(api);
    api.learning.watch(seriesId, 1, 3, TODAY);
    const panel = await openPanel();

    fireEvent.click(
      await within(learningCard(panel)).findByRole("button", {
        name: "Add a word met in S1 E3 of The Office",
      }),
    );
    const addPanel = await screen.findByRole("dialog", { name: "Add a word" });
    expect(addPanel).toHaveTextContent("The Office · S1 E3 · Episode 1.3");
    expect(screen.queryByRole("dialog", { name: "Log day" })).toBeNull();
    type(
      within(addPanel).getByRole("textbox", { name: "Word or expression" }),
      "work out",
    );
    fireEvent.click(
      await within(addPanel).findByRole(
        "radio",
        { name: /s'entraîner/ },
        { timeout: 3000 },
      ),
    );
    fireEvent.click(
      within(addPanel).getByRole("button", { name: "Save word" }),
    );
    await within(addPanel).findByText(/Saved “work out”/);
    fireEvent.click(within(addPanel).getByRole("button", { name: "Done" }));

    const reopened = await screen.findByRole("dialog", { name: "Log day" });
    expect(
      await within(reopened).findByText(/The Office · S1 E3 · .* · 1 word/),
    ).toBeInTheDocument();
    expect(
      api.learning.vocabulary.wordByTerm("work out")?.senses[0]?.sightings[0],
    ).toMatchObject({
      day: TODAY,
      place: { kind: "episode", season: 1, number: 3 },
    });
  });

  it("saves the current page of each book being read after a pause", async () => {
    const bookId = readingBook(api);
    const card = learningCard(await openPanel());

    expect(await within(card).findByText(CURRENT_BOOK)).toBeInTheDocument();
    expect(card).toHaveTextContent("Page 142 before · 448 pages");
    type(pageField(card), "172");

    await waitFor(() => {
      expect(card).toHaveTextContent("Learning30 pages");
    });
    expect(
      api
        .requestsTo(
          "PUT",
          `/api/learning/books/${String(bookId)}/progress/${TODAY}`,
        )
        .map((request) => request.body),
    ).toEqual([{ page: 172 }]);
    expect(pageField(card)).toHaveValue("172");
  });

  it("deletes the entry of the day when the page is cleared", async () => {
    const bookId = api.learning.addBook(
      { title: CURRENT_BOOK, pageCount: 448 },
      { [YESTERDAY]: 142, [TODAY]: 172 },
    );
    const card = learningCard(await openPanel());
    await within(card).findByText(CURRENT_BOOK);
    expect(pageField(card)).toHaveValue("172");

    type(pageField(card), "");

    await waitFor(() => {
      expect(
        api.requestsTo(
          "DELETE",
          `/api/learning/books/${String(bookId)}/progress/${TODAY}`,
        ),
      ).toHaveLength(1);
    });
    expect(api.learning.bookDetail(bookId).currentPage).toBe(142);
  });

  it("says why a page is refused and keeps what was typed", async () => {
    readingBook(api);
    const card = learningCard(await openPanel());
    await within(card).findByText(CURRENT_BOOK);

    type(pageField(card), "100");

    expect(await within(card).findByRole("alert")).toHaveTextContent(
      "The page must not be below page 142, entered on 2026-11-12.",
    );
    expect(pageField(card)).toHaveValue("100");
  });

  it("sums the day in its summary line: episodes and pages", async () => {
    const seriesId = watchedTheOffice(api);
    api.learning.watch(seriesId, 1, 3, TODAY);
    api.learning.watch(seriesId, 1, 4, TODAY);
    api.learning.addBook(
      { title: CURRENT_BOOK, pageCount: 448 },
      { [YESTERDAY]: 142, [TODAY]: 172 },
    );
    const card = learningCard(await openPanel());

    await waitFor(() => {
      expect(card).toHaveTextContent("Learning2 episodes · 30 pages");
    });
  });

  it("says where to add something when nothing is in progress", async () => {
    const card = learningCard(await openPanel());
    expect(
      await within(card).findByText(
        "Nothing is being watched or read. Add a series or a book on the Learning page.",
      ),
    ).toBeInTheDocument();
  });

  it("follows the day that is open", async () => {
    const seriesId = watchedTheOffice(api);
    api.learning.watch(seriesId, 1, 3, TODAY);
    const panel = await openPanel();
    await waitFor(() => {
      expect(learningCard(panel)).toHaveTextContent("Learning1 episode");
    });

    fireEvent.click(
      within(panel).getByRole("button", { name: "Previous day" }),
    );

    await waitFor(() => {
      expect(learningCard(panel)).not.toHaveTextContent("1 episode");
    });
    fireEvent.click(
      await within(learningCard(panel)).findByRole("button", {
        name: "Add S1 E4 of The Office",
      }),
    );
    await waitFor(() => {
      expect(
        api
          .requestsTo(
            "POST",
            `/api/learning/series/${String(seriesId)}/viewings/next`,
          )
          .at(-1)?.body,
      ).toMatchObject({ day: YESTERDAY });
    });
  });
});

describe("the Learning line of Today", () => {
  it("shows the episodes with their language and the pages of the day", async () => {
    const seriesId = watchedTheOffice(api);
    api.learning.watch(seriesId, 1, 3, TODAY);
    api.learning.watch(seriesId, 1, 4, TODAY);
    api.learning.addBook(
      { title: CURRENT_BOOK, pageCount: 448 },
      { [YESTERDAY]: 142, [TODAY]: 172 },
    );
    renderToday();
    await findDayList();

    await waitFor(() => {
      expect(dayLine("Learning")).toHaveTextContent(
        "Learning2 episodes in English30 pages",
      );
    });
    expect(
      within(dayGroup("Done")).getByRole("listitem", { name: "Learning" }),
    ).toBeInTheDocument();
  });

  it("has no line on a day without learning, and is never asked for", async () => {
    watchedTheOffice(api);
    renderToday();
    const day = await findDayList();

    expect(
      within(day).queryByRole("listitem", { name: "Learning" }),
    ).toBeNull();
  });

  it("follows what is added in the entry panel, then offers to edit it", async () => {
    watchedTheOffice(api);
    renderToday();
    await findDayList();

    fireEvent.click(screen.getByRole("button", { name: "Log day" }));
    const panel = screen.getByRole("dialog", { name: "Log day" });
    fireEvent.click(
      await within(panel).findByRole("button", {
        name: "Add S1 E3 of The Office",
      }),
    );

    await waitFor(() => {
      expect(dayLine("Learning")).toHaveTextContent("1 episode in English");
    });
    expect(
      within(dayLine("Learning")).getByRole("button", {
        name: "Edit learning",
      }),
    ).toBeInTheDocument();
  });

  it("shows the Learning pillar with its points, described as English, reading and vocabulary", async () => {
    renderToday();
    await findDayList();
    const progress = screen.getByRole("region", { name: "Progress" });

    expect(
      await within(progress).findByText("English, reading, vocabulary"),
    ).toBeInTheDocument();
    expect(
      within(progress).getByRole("progressbar", { name: "Learning" }),
    ).toHaveAttribute("aria-valuetext", "0 / 300");
    expect(
      within(progress).queryByText("Not tracked yet"),
    ).not.toBeInTheDocument();
    expect(progress).not.toHaveTextContent("instrument");
  });
});
