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
import {
  CURRENT_BOOK,
  readingBook,
  watchedTheOffice,
} from "../../test/render-learning";
import { AppProviders } from "../../test/app-providers";
import { createDataClient } from "../data";
import {
  learningLocationOf,
  learningParametersOf,
  vocabularyPathOf,
} from "./LearningRoute";
import { bookVocabularyPath, seriesVocabularyPath } from "./paths";
import { appRoutes } from "./routes";

const TODAY = "2026-11-14";

let api: FakeApi;

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

function locationOf(search: string) {
  return learningLocationOf(new URLSearchParams(search));
}

function seedWord(
  term: string,
  place:
    | { kind: "episode"; episodeId: number }
    | { kind: "book"; bookId: number; page: number | null },
): number {
  return api.learning.vocabulary.addWord({
    term,
    senses: [
      {
        translation: `sens de ${term}`,
        sightings: [{ place, day: "2026-11-10" }],
      },
    ],
  });
}

function officeWithBummer(): { seriesId: number; episodeId: number } {
  const seriesId = watchedTheOffice(api);
  const episodeId = api.learning.episodeId(seriesId, 2, 3);
  seedWord("bummer", { kind: "episode", episodeId });
  return { seriesId, episodeId };
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Learning location", () => {
  it("is the series view without a panel by default", () => {
    expect(locationOf("")).toEqual({ view: "series", panel: null });
    expect(locationOf("view=films")).toEqual({ view: "series", panel: null });
  });

  it("reads the books view, an open series, an open book and the manual entry", () => {
    expect(locationOf("view=books")).toEqual({ view: "books", panel: null });
    expect(locationOf("series=12")).toEqual({
      view: "series",
      panel: { kind: "series", id: 12 },
    });
    expect(locationOf("view=books&book=3")).toEqual({
      view: "books",
      panel: { kind: "book", id: 3 },
    });
    expect(locationOf("new=book")).toEqual({
      view: "books",
      panel: { kind: "new-book" },
    });
  });

  it("reads the Vocabulary view and an open word", () => {
    expect(locationOf("view=vocabulary")).toEqual({
      view: "vocabulary",
      panel: null,
    });
    expect(locationOf("view=vocabulary&word=5")).toEqual({
      view: "vocabulary",
      panel: { kind: "word", id: 5 },
    });
    expect(locationOf("word=5")).toEqual({
      view: "vocabulary",
      panel: { kind: "word", id: 5 },
    });
    expect(locationOf("view=vocabulary&word=x")).toEqual({
      view: "vocabulary",
      panel: null,
    });
    expect(learningParametersOf({ view: "vocabulary", panel: null })).toEqual({
      view: "vocabulary",
    });
    expect(
      learningParametersOf({
        view: "vocabulary",
        panel: { kind: "word", id: 5 },
      }),
    ).toEqual({ view: "vocabulary", word: "5" });
  });

  it("reads the Videos view and an open video, and writes them back", () => {
    expect(locationOf("view=videos")).toEqual({ view: "videos", panel: null });
    expect(locationOf("view=videos&video=9")).toEqual({
      view: "videos",
      panel: { kind: "video", id: 9 },
    });
    expect(locationOf("video=9")).toEqual({
      view: "videos",
      panel: { kind: "video", id: 9 },
    });
    expect(locationOf("view=videos&video=x")).toEqual({
      view: "videos",
      panel: null,
    });
    expect(learningParametersOf({ view: "videos", panel: null })).toEqual({
      view: "videos",
    });
    expect(
      learningParametersOf({
        view: "videos",
        panel: { kind: "video", id: 9 },
      }),
    ).toEqual({ view: "videos", video: "9" });
  });

  it("ignores an identifier that is not a record identifier", () => {
    expect(locationOf("series=abc")).toEqual({ view: "series", panel: null });
    expect(locationOf("view=books&book=0")).toEqual({
      view: "books",
      panel: null,
    });
  });

  it("is written back with as few parameters as possible", () => {
    expect(learningParametersOf({ view: "series", panel: null })).toEqual({});
    expect(learningParametersOf({ view: "books", panel: null })).toEqual({
      view: "books",
    });
    expect(
      learningParametersOf({
        view: "series",
        panel: { kind: "series", id: 12 },
      }),
    ).toEqual({ series: "12" });
    expect(
      learningParametersOf({ view: "books", panel: { kind: "book", id: 3 } }),
    ).toEqual({ view: "books", book: "3" });
    expect(
      learningParametersOf({ view: "books", panel: { kind: "new-book" } }),
    ).toEqual({ view: "books", new: "book" });
  });
});

describe('route "/areas/learning"', () => {
  it("is reached from the Learning row under Areas, with its colour square", async () => {
    renderAt("/");
    const areas = screen.getByRole("region", { name: "Areas" });
    const row = within(areas).getByRole("link", { name: "Learning" });
    expect(row.querySelector('[data-area="learning"]')).not.toBeNull();

    fireEvent.click(row);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Learning" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Series" })).toBeChecked();
    expect(
      within(screen.getByRole("region", { name: "Areas" })).getByRole("link", {
        name: "Learning",
      }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("opens the Vocabulary view and a word from their address", async () => {
    const seriesId = watchedTheOffice(api);
    const wordId = api.learning.vocabulary.addWord({
      term: "bummer",
      senses: [
        {
          translation: "déception",
          sightings: [
            {
              place: {
                kind: "episode",
                episodeId: api.learning.episodeId(seriesId, 1, 1),
              },
              day: "2026-11-10",
            },
          ],
        },
      ],
    });
    const router = renderAt("/areas/learning?view=vocabulary");

    expect(screen.getByRole("radio", { name: "Vocabulary" })).toBeChecked();
    fireEvent.click(await screen.findByRole("button", { name: "bummer" }));

    expect(
      await screen.findByRole("dialog", { name: "bummer" }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe(
      `?view=vocabulary&word=${String(wordId)}`,
    );
  });

  it("opens the books view from its address", async () => {
    readingBook(api);
    renderAt("/areas/learning?view=books");

    expect(
      await screen.findByRole("region", { name: "Reading" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Books" })).toBeChecked();
  });

  it("keeps the open series in the address and closes it by going back to the library", async () => {
    const id = watchedTheOffice(api);
    const router = renderAt("/areas/learning");

    fireEvent.click(
      await screen.findByRole("button", { name: "Open The Office" }),
    );
    const panel = await screen.findByRole("dialog", { name: "The Office" });
    expect(router.state.location.search).toBe(`?series=${String(id)}`);

    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(router.state.location.search).toBe("");
  });

  it("opens a book straight from its address", async () => {
    const id = readingBook(api);
    renderAt(`/areas/learning?view=books&book=${String(id)}`);

    expect(
      await screen.findByRole("dialog", { name: CURRENT_BOOK }),
    ).toBeInTheDocument();
  });
});

describe("the vocabulary page addresses", () => {
  it("name the series, optionally an episode, or the book", () => {
    expect(seriesVocabularyPath(12)).toBe(
      "/areas/learning/series/12/vocabulary",
    );
    expect(seriesVocabularyPath(12, 340)).toBe(
      "/areas/learning/series/12/vocabulary?episode=340",
    );
    expect(bookVocabularyPath(3)).toBe("/areas/learning/books/3/vocabulary");
    expect(
      vocabularyPathOf({ kind: "series", seriesId: 12, episodeId: 340 }),
    ).toBe("/areas/learning/series/12/vocabulary?episode=340");
    expect(
      vocabularyPathOf({ kind: "series", seriesId: 12, episodeId: null }),
    ).toBe("/areas/learning/series/12/vocabulary");
    expect(vocabularyPathOf({ kind: "book", bookId: 3 })).toBe(
      "/areas/learning/books/3/vocabulary",
    );
  });
});

describe('route "/areas/learning/series/:id/vocabulary"', () => {
  it("shows the vocabulary of the series in the shell, with Learning current and no panel", async () => {
    const { seriesId } = officeWithBummer();
    renderAt(seriesVocabularyPath(seriesId));

    expect(
      await within(screen.getByRole("main")).findByRole("heading", {
        level: 1,
        name: "The Office · Vocabulary",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("1 word · 1 sighting · 1 episode"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Areas" })).getByRole("link", {
        name: "Learning",
      }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("is opened on an episode from its word count in the series panel", async () => {
    const { seriesId, episodeId } = officeWithBummer();
    const router = renderAt(`/areas/learning?series=${String(seriesId)}`);
    const panel = await screen.findByRole("dialog", { name: "The Office" });

    fireEvent.click(
      await within(panel).findByRole("button", {
        name: "1 word met in S2 E3",
      }),
    );

    expect(router.state.location.pathname).toBe(
      `/areas/learning/series/${String(seriesId)}/vocabulary`,
    );
    expect(router.state.location.search).toBe(`?episode=${String(episodeId)}`);
    expect(
      await screen.findByRole("list", { name: "Words met in S2 E3" }),
    ).toHaveTextContent("bummersens de bummer");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is opened from Open vocabulary in the series panel and from the library tile", async () => {
    const { seriesId } = officeWithBummer();
    const router = renderAt(`/areas/learning?series=${String(seriesId)}`);
    const panel = await screen.findByRole("dialog", { name: "The Office" });

    fireEvent.click(
      await within(panel).findByRole("button", { name: "Open vocabulary" }),
    );
    expect(router.state.location.pathname).toBe(seriesVocabularyPath(seriesId));
    expect(router.state.location.search).toBe("");

    fireEvent.click(await screen.findByRole("button", { name: "Learning" }));
    expect(router.state.location.pathname).toBe("/areas/learning");
    expect(router.state.location.search).toBe("");

    fireEvent.click(
      await screen.findByRole("button", { name: "1 word met in The Office" }),
    );
    expect(router.state.location.pathname).toBe(seriesVocabularyPath(seriesId));
  });

  it("is opened from the Vocabulary view filtered on the series", async () => {
    const { seriesId } = officeWithBummer();
    const router = renderAt("/areas/learning?view=vocabulary");
    await screen.findByRole("button", { name: "bummer" });

    fireEvent.click(screen.getByRole("button", { name: /^Met in:/ }));
    fireEvent.click(screen.getByRole("option", { name: "The Office" }));
    fireEvent.click(screen.getByRole("button", { name: "Open vocabulary" }));

    expect(router.state.location.pathname).toBe(seriesVocabularyPath(seriesId));
  });

  it("keeps the open word in the address and closes it without leaving the page", async () => {
    const { seriesId, episodeId } = officeWithBummer();
    const router = renderAt(seriesVocabularyPath(seriesId, episodeId));

    fireEvent.click(await screen.findByRole("button", { name: "bummer" }));
    const panel = await screen.findByRole("dialog", { name: "bummer" });
    expect(router.state.location.search).toMatch(
      new RegExp(`^\\?episode=${String(episodeId)}&word=\\d+$`),
    );

    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe(seriesVocabularyPath(seriesId));
    expect(router.state.location.search).toBe(`?episode=${String(episodeId)}`);
  });

  it("goes from a sighting of the word panel to the series on the Learning page", async () => {
    const { seriesId } = officeWithBummer();
    const router = renderAt(seriesVocabularyPath(seriesId));
    fireEvent.click(await screen.findByRole("button", { name: "bummer" }));
    const panel = await screen.findByRole("dialog", { name: "bummer" });

    fireEvent.click(
      await within(panel).findByRole("button", {
        name: "The Office · S2 E3 · Episode 2.3",
      }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/areas/learning");
    });
    expect(router.state.location.search).toBe(`?series=${String(seriesId)}`);
  });

  it("answers Page not found for an identifier that is not a record identifier", async () => {
    renderAt("/areas/learning/series/abc/vocabulary");

    expect(await screen.findByText("Page not found")).toBeInTheDocument();
  });
});

describe('route "/areas/learning/books/:id/vocabulary"', () => {
  it("is opened from the book panel and goes back to the books", async () => {
    const bookId = readingBook(api);
    seedWord("mémoire", { kind: "book", bookId, page: 52 });
    const router = renderAt(
      `/areas/learning?view=books&book=${String(bookId)}`,
    );
    const panel = await screen.findByRole("dialog", { name: CURRENT_BOOK });

    fireEvent.click(
      await within(panel).findByRole("button", { name: "Open vocabulary" }),
    );

    expect(router.state.location.pathname).toBe(bookVocabularyPath(bookId));
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: `${CURRENT_BOOK} · Vocabulary`,
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("list", { name: "Words by page" }),
    ).toHaveTextContent("p. 52mémoiresens de mémoire");

    fireEvent.click(screen.getByRole("button", { name: "Learning" }));
    expect(router.state.location.pathname).toBe("/areas/learning");
    expect(router.state.location.search).toBe("?view=books");
  });

  it("is opened from the Vocabulary view filtered on the book", async () => {
    const bookId = readingBook(api);
    seedWord("mémoire", { kind: "book", bookId, page: null });
    const router = renderAt("/areas/learning?view=vocabulary");
    await screen.findByRole("button", { name: "mémoire" });

    fireEvent.click(screen.getByRole("button", { name: /^Met in:/ }));
    fireEvent.click(screen.getByRole("option", { name: CURRENT_BOOK }));
    fireEvent.click(screen.getByRole("button", { name: "Open vocabulary" }));

    expect(router.state.location.pathname).toBe(bookVocabularyPath(bookId));
    expect(
      await screen.findByRole("region", { name: "No page" }),
    ).toHaveTextContent("mémoire");
  });

  it("answers Page not found for an identifier that is not a record identifier", async () => {
    renderAt("/areas/learning/books/0/vocabulary");

    expect(await screen.findByText("Page not found")).toBeInTheDocument();
  });
});

describe("the Videos view in the address", () => {
  it("opens on the videos, then on the panel of a video, and comes back to the list", async () => {
    const id = api.learning.addVideo({ title: "Why harbours silt up" });
    const router = renderAt("/areas/learning?view=videos");

    fireEvent.click(
      await screen.findByRole("button", { name: "Why harbours silt up" }),
    );

    await waitFor(() => {
      expect(router.state.location.search).toBe(
        `?view=videos&video=${String(id)}`,
      );
    });
    const panel = await screen.findByRole("dialog", {
      name: "Why harbours silt up",
    });

    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(router.state.location.search).toBe("?view=videos");
    });
  });

  it("opens the video of a word from the word panel", async () => {
    const id = api.learning.addVideo({ title: "Why harbours silt up" });
    const wordId = api.learning.vocabulary.addWord({
      term: "silt",
      senses: [
        {
          translation: "limon",
          sightings: [
            { place: { kind: "video", videoId: id }, day: "2026-11-10" },
          ],
        },
      ],
    });
    const router = renderAt(
      `/areas/learning?view=vocabulary&word=${String(wordId)}`,
    );
    const panel = await screen.findByRole("dialog", { name: "silt" });

    fireEvent.click(
      await within(panel).findByRole("button", {
        name: "Why harbours silt up · Tidewater Notes",
      }),
    );

    await waitFor(() => {
      expect(router.state.location.search).toBe(
        `?view=videos&video=${String(id)}`,
      );
    });
  });
});
