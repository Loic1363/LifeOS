import type { SightingPlace } from "@lifeos/contracts";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import {
  SEARCH_WAIT,
  findPanel,
  type,
  watchedTheOffice,
} from "../../../test/render-learning";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { createDataClient, DataProvider } from "../../data";
import { defaultTheme, toCustomProperties } from "../../style";
import { NO_PAGE, NO_WORD_NOTED_IN_BOOK } from "./book-vocabulary-view";
import {
  ADD_WORD,
  BookVocabularyPage,
  WORDS_BY_PAGE,
  WORDS_WITHOUT_PAGE,
} from "./BookVocabularyPage";
import {
  COLLAPSE_ALL,
  EXPAND_ALL,
  NO_WORD_IN_SERIES,
  SHOW_EMPTY_EPISODES,
} from "./series-vocabulary-view";
import placeVocabularyStyles from "./place-vocabulary.module.css?raw";
import { SeriesVocabularyPage } from "./SeriesVocabularyPage";
import {
  NO_ENTRY_MATCHES,
  PAGE_SEARCH,
  playLabel,
} from "./vocabulary-entry-view";

const TODAY = "2026-11-14";

let api: FakeApi;
let scrolledTo: Element[];

interface Visit {
  backs: number;
  places: SightingPlace[];
}

interface SeriesHarnessProps {
  seriesId: number;
  episodeId: number | null;
  visit: Visit;
}

function SeriesHarness({
  seriesId,
  episodeId,
  visit,
}: SeriesHarnessProps): ReactElement {
  const [wordId, setWordId] = useState<number | null>(null);
  return (
    <SeriesVocabularyPage
      seriesId={seriesId}
      episodeId={episodeId}
      wordId={wordId}
      onBack={() => {
        visit.backs += 1;
      }}
      onOpenWord={setWordId}
      onOpenPlace={(place) => {
        visit.places.push(place);
      }}
    />
  );
}

function BookHarness({
  bookId,
  visit,
}: {
  bookId: number;
  visit: Visit;
}): ReactElement {
  const [wordId, setWordId] = useState<number | null>(null);
  return (
    <BookVocabularyPage
      bookId={bookId}
      wordId={wordId}
      onBack={() => {
        visit.backs += 1;
      }}
      onOpenWord={setWordId}
      onOpenPlace={(place) => {
        visit.places.push(place);
      }}
    />
  );
}

function renderSeriesPage(
  seriesId: number,
  episodeId: number | null = null,
): Visit {
  const visit: Visit = { backs: 0, places: [] };
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <SeriesHarness seriesId={seriesId} episodeId={episodeId} visit={visit} />
    </DataProvider>,
  );
  return visit;
}

function renderBookPage(bookId: number): Visit {
  const visit: Visit = { backs: 0, places: [] };
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <BookHarness bookId={bookId} visit={visit} />
    </DataProvider>,
  );
  return visit;
}

function episode(seriesId: number, season: number, number: number) {
  return {
    kind: "episode" as const,
    episodeId: api.learning.episodeId(seriesId, season, number),
  };
}

function seedOffice(): number {
  const id = watchedTheOffice(api);
  const { vocabulary } = api.learning;
  vocabulary.addWord({
    term: "awkward",
    senses: [
      {
        partOfSpeech: "adjective",
        translation: "gênant",
        sightings: [
          {
            place: episode(id, 1, 1),
            day: "2026-11-10",
            line: "Well, that was awkward.",
          },
          { place: episode(id, 2, 3), day: "2026-11-12" },
        ],
      },
    ],
  });
  vocabulary.addWord({
    term: "prank",
    senses: [
      {
        partOfSpeech: "noun",
        translation: "farce",
        sightings: [
          {
            place: episode(id, 1, 1),
            day: "2026-11-10",
            contextNote: "Jim and the stapler",
          },
        ],
      },
    ],
  });
  vocabulary.addWord({
    term: "work out",
    phonetic: "/ˌwɝk ˈaʊt/",
    audio: true,
    senses: [
      {
        partOfSpeech: "verb",
        translation: "s'entraîner",
        ownNote: "à la salle",
        sightings: [
          {
            place: episode(id, 1, 2),
            day: "2026-11-11",
            line: "I'm working out today",
            contextNote: "Dwight, about the gym",
          },
        ],
      },
    ],
  });
  vocabulary.addWord({
    term: "bummer",
    senses: [
      {
        partOfSpeech: "noun",
        translation: null,
        ownNote: "Une déception",
        sightings: [{ place: episode(id, 2, 3), day: "2026-11-12" }],
      },
    ],
  });
  return id;
}

async function openOffice(episodeId: number | null = null): Promise<{
  id: number;
  visit: Visit;
}> {
  const id = seedOffice();
  const visit = renderSeriesPage(
    id,
    episodeId === null ? null : api.learning.episodeId(id, 2, episodeId),
  );
  await screen.findByRole("region", { name: "Season 1" });
  return { id, visit };
}

function season(number: number): HTMLElement {
  return screen.getByRole("region", { name: `Season ${String(number)}` });
}

function seasonToggle(number: number): HTMLElement {
  return within(season(number)).getByRole("button", {
    name: `Season ${String(number)}`,
  });
}

function wordsMetIn(code: string): HTMLElement | null {
  return screen.queryByRole("list", { name: `Words met in ${code}` });
}

function rowsMetIn(code: string): HTMLElement[] {
  return within(
    screen.getByRole("list", { name: `Words met in ${code}` }),
  ).getAllByRole("listitem");
}

function rowMetIn(code: string, position: number): HTMLElement {
  const row = rowsMetIn(code)[position];
  if (row === undefined) {
    throw new Error(`${code} lists no word at position ${String(position)}`);
  }
  return row;
}

function termsIn(list: HTMLElement | null): readonly (string | null)[] {
  return list === null
    ? []
    : within(list)
        .getAllByRole("listitem")
        .map((row) => within(row).getAllByRole("button")[0]?.textContent ?? "");
}

function searchField(): HTMLElement {
  return screen.getByRole("searchbox", { name: PAGE_SEARCH });
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  scrolledTo = [];
  Element.prototype.scrollIntoView = function scrollIntoView(this: Element) {
    scrolledTo.push(this);
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the series vocabulary page", () => {
  it("is headed by the series name, Vocabulary and the totals", async () => {
    await openOffice();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "The Office · Vocabulary",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("4 words · 5 sightings · 3 episodes"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Cover of The Office" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("lists every word of every episode with words, by season and episode", async () => {
    await openOffice();
    fireEvent.click(screen.getByRole("button", { name: EXPAND_ALL }));

    expect(
      screen
        .getAllByRole("region")
        .map((region) => region.getAttribute("aria-label")),
    ).toEqual(["Season 1", "Season 2"]);
    expect(season(1)).toHaveTextContent("Season 13 words · 2 episodes");
    expect(season(1)).toHaveTextContent("E1 · Episode 1.12 words+ Word");
    expect(season(1)).toHaveTextContent("E2 · Episode 1.21 word+ Word");
    expect(termsIn(wordsMetIn("S1 E1"))).toEqual(["awkward", "prank"]);
    expect(termsIn(wordsMetIn("S1 E2"))).toEqual(["work out"]);
    expect(season(2)).toHaveTextContent("Season 22 words · 1 episode");
    expect(termsIn(wordsMetIn("S2 E3"))).toEqual(["awkward", "bummer"]);
  });

  it("shows a word with its phonetics, its French meaning, its part of speech, the line and the notes", async () => {
    await openOffice();
    const row = rowMetIn("S1 E2", 0);

    expect(row).toHaveTextContent(
      "work out/ˌwɝk ˈaʊt/s'entraînerverbà la salle“I'm working out today”Dwight, about the gym",
    );
    expect(
      within(row).getByRole("button", { name: playLabel("work out") }),
    ).toBeInTheDocument();
  });

  it("shows the own note as the meaning of a sense without French, once", async () => {
    await openOffice();
    fireEvent.click(seasonToggle(2));
    fireEvent.click(
      within(season(2)).getByRole("button", { name: "E3 · Episode 2.3" }),
    );

    const bummer = rowMetIn("S2 E3", 1);
    expect(bummer.textContent).toBe("bummerUne déceptionnoun");
    expect(
      within(bummer).queryByRole("button", { name: playLabel("bummer") }),
    ).not.toBeInTheDocument();
  });

  it("opens the season of the latest viewing with its episodes with words expanded, the others closed", async () => {
    await openOffice();

    expect(seasonToggle(1)).toHaveAttribute("aria-expanded", "true");
    expect(seasonToggle(2)).toHaveAttribute("aria-expanded", "false");
    expect(
      within(season(1)).getByRole("button", { name: "E1 · Episode 1.1" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(wordsMetIn("S1 E1")).not.toBeNull();
    expect(wordsMetIn("S1 E2")).not.toBeNull();
    expect(wordsMetIn("S2 E3")).toBeNull();
    expect(season(2)).not.toHaveTextContent("Episode 2.3");
  });

  it("hides the episodes and seasons without words behind a switch that is off", async () => {
    await openOffice();
    const toggle = screen.getByRole("switch", { name: SHOW_EMPTY_EPISODES });

    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(season(1)).not.toHaveTextContent("Episode 1.3");
    expect(
      screen.queryByRole("region", { name: "Season 3" }),
    ).not.toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(season(1)).toHaveTextContent("E3 · Episode 1.30 words+ Word");
    expect(
      within(season(1)).queryByRole("button", { name: "E3 · Episode 1.3" }),
    ).not.toBeInTheDocument();
    expect(season(3)).toHaveTextContent("Season 30 words · 0 episodes");
    expect(wordsMetIn("S1 E1")).not.toBeNull();

    fireEvent.click(toggle);
    expect(season(1)).not.toHaveTextContent("Episode 1.3");
  });

  it("collapses and expands an episode and a season", async () => {
    await openOffice();
    const pilot = within(season(1)).getByRole("button", {
      name: "E1 · Episode 1.1",
    });

    fireEvent.click(pilot);
    expect(pilot).toHaveAttribute("aria-expanded", "false");
    expect(wordsMetIn("S1 E1")).toBeNull();
    expect(wordsMetIn("S1 E2")).not.toBeNull();

    fireEvent.click(seasonToggle(1));
    expect(season(1)).not.toHaveTextContent("Episode 1.2");

    fireEvent.click(seasonToggle(1));
    expect(wordsMetIn("S1 E1")).toBeNull();
    expect(wordsMetIn("S1 E2")).not.toBeNull();
  });

  it("expands everything, then collapses the episodes and leaves the seasons open", async () => {
    await openOffice();

    fireEvent.click(screen.getByRole("button", { name: EXPAND_ALL }));
    expect(seasonToggle(2)).toHaveAttribute("aria-expanded", "true");
    expect(wordsMetIn("S1 E1")).not.toBeNull();
    expect(wordsMetIn("S1 E2")).not.toBeNull();
    expect(wordsMetIn("S2 E3")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: COLLAPSE_ALL }));
    expect(seasonToggle(1)).toHaveAttribute("aria-expanded", "true");
    expect(seasonToggle(2)).toHaveAttribute("aria-expanded", "true");
    expect(wordsMetIn("S1 E1")).toBeNull();
    expect(wordsMetIn("S1 E2")).toBeNull();
    expect(wordsMetIn("S2 E3")).toBeNull();
    expect(season(1)).toHaveTextContent("Episode 1.1");
    expect(season(1)).toHaveTextContent("Episode 1.2");
    expect(season(2)).toHaveTextContent("Episode 2.3");
  });

  it("leaves a closed season closed when the episodes are collapsed", async () => {
    await openOffice();
    expect(seasonToggle(1)).toHaveAttribute("aria-expanded", "true");
    expect(seasonToggle(2)).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(screen.getByRole("button", { name: COLLAPSE_ALL }));

    expect(seasonToggle(1)).toHaveAttribute("aria-expanded", "true");
    expect(seasonToggle(2)).toHaveAttribute("aria-expanded", "false");
    expect(wordsMetIn("S1 E1")).toBeNull();
    expect(wordsMetIn("S1 E2")).toBeNull();
    expect(season(1)).toHaveTextContent("Episode 1.1");
  });

  it("gives every word row 12 px of padding above and below", () => {
    const entry = placeVocabularyStyles.slice(
      placeVocabularyStyles.indexOf(".entry {"),
      placeVocabularyStyles.indexOf(
        "}",
        placeVocabularyStyles.indexOf(".entry {"),
      ),
    );

    expect(entry).toContain("padding: var(--space-3) 0");
    expect(toCustomProperties(defaultTheme)["--space-3"]).toBe("12px");
  });

  it("searches terms, French meanings, lines and notes, and expands the matching episodes", async () => {
    await openOffice();

    type(searchField(), "awk");
    expect(screen.getByRole("status")).toHaveTextContent("1 of 4 words");
    expect(termsIn(wordsMetIn("S1 E1"))).toEqual(["awkward"]);
    expect(termsIn(wordsMetIn("S2 E3"))).toEqual(["awkward"]);
    expect(wordsMetIn("S1 E2")).toBeNull();
    expect(season(1)).not.toHaveTextContent("Episode 1.2");
    expect(seasonToggle(2)).toHaveAttribute("aria-expanded", "true");

    type(searchField(), "entrainer");
    expect(termsIn(wordsMetIn("S1 E2"))).toEqual(["work out"]);
    expect(
      screen.queryByRole("region", { name: "Season 2" }),
    ).not.toBeInTheDocument();

    type(searchField(), "the gym");
    expect(termsIn(wordsMetIn("S1 E2"))).toEqual(["work out"]);
    type(searchField(), "stapler");
    expect(termsIn(wordsMetIn("S1 E1"))).toEqual(["prank"]);
    type(searchField(), "deception");
    expect(termsIn(wordsMetIn("S2 E3"))).toEqual(["bummer"]);
  });

  it("says when nothing matches, and comes back to the state of before the search", async () => {
    await openOffice();

    type(searchField(), "zzz");
    expect(screen.getByRole("status")).toHaveTextContent(NO_ENTRY_MATCHES);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();

    type(searchField(), "");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(seasonToggle(1)).toHaveAttribute("aria-expanded", "true");
    expect(seasonToggle(2)).toHaveAttribute("aria-expanded", "false");
    expect(termsIn(wordsMetIn("S1 E1"))).toEqual(["awkward", "prank"]);
  });

  it("opens the existing word panel from a term", async () => {
    await openOffice();

    fireEvent.click(
      within(rowMetIn("S1 E2", 0)).getByRole("button", { name: "work out" }),
    );

    const panel = await findPanel("work out");
    expect(await within(panel).findByText(/Met once/)).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("plays the stored pronunciation of a word", async () => {
    const played: string[] = [];
    vi.stubGlobal(
      "Audio",
      class {
        constructor(private readonly source: string) {}

        play(): Promise<void> {
          played.push(this.source);
          return Promise.resolve();
        }
      },
    );
    await openOffice();

    fireEvent.click(
      screen.getByRole("button", { name: playLabel("work out") }),
    );

    expect(played).toHaveLength(1);
    expect(played[0]).toMatch(/^\/api\/learning\/pronunciations\/\d+$/);
  });

  it("adds a word from an episode with + Word, and lists it there", async () => {
    const { id } = await openOffice();
    fireEvent.click(screen.getByRole("switch", { name: SHOW_EMPTY_EPISODES }));

    fireEvent.click(
      within(season(1)).getByRole("button", {
        name: "Add a word met in S1 E3",
      }),
    );
    const panel = await findPanel("Add a word");
    expect(panel).toHaveTextContent("The Office · S1 E3 · Episode 1.3");
    type(
      within(panel).getByRole("textbox", { name: "Word or expression" }),
      "pull a prank",
    );
    fireEvent.click(
      await within(panel).findByRole(
        "radio",
        { name: "Write my own meaning" },
        SEARCH_WAIT,
      ),
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));
    await within(panel).findByText(/Saved “pull a prank”/);
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(termsIn(wordsMetIn("S1 E3"))).toEqual(["pull a prank"]);
    });
    expect(
      screen.getByText("5 words · 6 sightings · 4 episodes"),
    ).toBeInTheDocument();
    expect(
      api.learning.vocabulary.wordByTerm("pull a prank")?.senses[0]
        ?.sightings[0]?.place,
    ).toMatchObject({
      kind: "episode",
      episodeId: api.learning.episodeId(id, 1, 3),
    });
  });

  it("opens on a given episode: its season open, the episode expanded and scrolled to", async () => {
    await openOffice(3);

    expect(seasonToggle(2)).toHaveAttribute("aria-expanded", "true");
    expect(seasonToggle(1)).toHaveAttribute("aria-expanded", "false");
    expect(termsIn(wordsMetIn("S2 E3"))).toEqual(["awkward", "bummer"]);
    expect(scrolledTo).toHaveLength(1);
    expect(scrolledTo[0]).toHaveTextContent("E3 · Episode 2.3");
  });

  it("scrolls nowhere without a given episode", async () => {
    await openOffice();

    expect(scrolledTo).toEqual([]);
  });

  it("goes back to the Learning page", async () => {
    const { visit } = await openOffice();

    fireEvent.click(screen.getByRole("button", { name: "Learning" }));

    expect(visit.backs).toBe(1);
  });

  it("invites to show the episodes when the series has no word", async () => {
    const id = watchedTheOffice(api);
    renderSeriesPage(id);

    expect(await screen.findByText(NO_WORD_IN_SERIES)).toBeInTheDocument();
    expect(
      screen.getByText("0 words · 0 sightings · 0 episodes"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: SHOW_EMPTY_EPISODES }));
    expect(seasonToggle(1)).toHaveAttribute("aria-expanded", "true");
    expect(season(1)).toHaveTextContent("E1 · Episode 1.10 words+ Word");
  });

  it("stacks the word rows in a single column at 390 px", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    await openOffice();

    expect(wordsMetIn("S1 E1")).toHaveAttribute("data-layout", "narrow");
  });

  it("puts the meaning and the line in one column beside the term between 768 and 1280 px", async () => {
    setViewportWidth(1024);
    await openOffice();

    expect(wordsMetIn("S1 E1")).toHaveAttribute("data-layout", "compact");
  });

  it("uses three columns on a wide screen", async () => {
    await openOffice();

    expect(wordsMetIn("S1 E1")).toHaveAttribute("data-layout", "wide");
  });

  it("says when the vocabulary cannot be loaded", async () => {
    renderSeriesPage(999);

    expect(
      await screen.findByText("Couldn't load the vocabulary of the series"),
    ).toBeInTheDocument();
  });
});

describe("the book vocabulary page", () => {
  function seedBook(): number {
    const bookId = api.learning.addBook({
      title: "Project Hail Mary",
      authors: ["Andy Weir"],
      language: "english",
      pageCount: 476,
    });
    const page = (number: number | null) => ({
      kind: "book" as const,
      bookId,
      page: number,
    });
    const { vocabulary } = api.learning;
    vocabulary.addWord({
      term: "numb",
      senses: [
        {
          partOfSpeech: "adjective",
          translation: "engourdi",
          sightings: [
            { place: page(48), day: "2026-11-05", line: "My legs are numb." },
          ],
        },
      ],
    });
    vocabulary.addWord({
      term: "oar",
      senses: [
        {
          partOfSpeech: "noun",
          translation: "rame",
          sightings: [{ place: page(null), day: "2026-11-08" }],
        },
      ],
    });
    vocabulary.addWord({
      term: "squint",
      senses: [
        {
          partOfSpeech: "verb",
          translation: "plisser les yeux",
          sightings: [
            { place: page(12), day: "2026-11-02" },
            { place: page(104), day: "2026-11-09" },
          ],
        },
      ],
    });
    return bookId;
  }

  async function openBook(): Promise<Visit> {
    const visit = renderBookPage(seedBook());
    await screen.findByRole("list", { name: WORDS_BY_PAGE });
    return visit;
  }

  it("is headed by the title, Vocabulary and the totals", async () => {
    await openBook();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Project Hail Mary · Vocabulary",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("3 words · 4 sightings")).toBeInTheDocument();
  });

  it("lists the words by page with the page in front, then those without a page under No page", async () => {
    await openBook();
    const paged = within(
      screen.getByRole("list", { name: WORDS_BY_PAGE }),
    ).getAllByRole("listitem");

    expect(paged.map((row) => row.textContent)).toEqual([
      "p. 12squintplisser les yeuxverb",
      "p. 48numbengourdiadjective“My legs are numb.”",
      "p. 104squintplisser les yeuxverb",
    ]);
    const noPage = screen.getByRole("region", { name: NO_PAGE });
    expect(
      within(noPage).getByRole("heading", { level: 2, name: NO_PAGE }),
    ).toBeInTheDocument();
    expect(
      within(
        within(noPage).getByRole("list", { name: WORDS_WITHOUT_PAGE }),
      ).getAllByRole("listitem")[0],
    ).toHaveTextContent("oarramenoun");
    expect(
      screen
        .getByRole("list", { name: WORDS_BY_PAGE })
        .compareDocumentPosition(noPage) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("searches within the book", async () => {
    await openBook();

    type(searchField(), "legs");
    expect(
      within(screen.getByRole("list", { name: WORDS_BY_PAGE }))
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["p. 48numbengourdiadjective“My legs are numb.”"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 3 words");
    expect(
      screen.queryByRole("region", { name: NO_PAGE }),
    ).not.toBeInTheDocument();

    type(searchField(), "zzz");
    expect(screen.getByRole("status")).toHaveTextContent(NO_ENTRY_MATCHES);
  });

  it("opens the word panel from a term and goes back to the Learning page", async () => {
    const visit = await openBook();

    fireEvent.click(screen.getByRole("button", { name: "numb" }));
    const panel = await findPanel("numb");
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Learning" }));

    expect(visit.backs).toBe(1);
  });

  it("adds a word from the page with + Word and its page field, and lists it at that page", async () => {
    await openBook();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Add a word met in Project Hail Mary",
      }),
    );
    const panel = await findPanel("Add a word");
    expect(panel).toHaveTextContent("Project Hail Mary");
    type(
      within(panel).getByRole("textbox", { name: "Word or expression" }),
      "bulkhead",
    );
    fireEvent.click(
      await within(panel).findByRole(
        "radio",
        { name: "Write my own meaning" },
        SEARCH_WAIT,
      ),
    );
    type(
      within(panel).getByRole("textbox", { name: "Own note (optional)" }),
      "cloison étanche",
    );
    type(within(panel).getByRole("textbox", { name: "Page" }), "60");
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));
    await within(panel).findByText(/Saved “bulkhead”/);
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(
        within(screen.getByRole("list", { name: WORDS_BY_PAGE }))
          .getAllByRole("listitem")
          .map((row) => row.querySelector("button")?.textContent),
      ).toEqual(["squint", "numb", "bulkhead", "squint"]);
    });
    expect(
      api.learning.vocabulary.wordByTerm("bulkhead")?.senses[0]?.sightings[0]
        ?.place,
    ).toMatchObject({ kind: "book", page: 60 });
    expect(screen.getByText("4 words · 5 sightings")).toBeInTheDocument();
  });

  it("shows + Word in the header of the book page, beside the search", async () => {
    await openBook();

    const button = screen.getByRole("button", {
      name: "Add a word met in Project Hail Mary",
    });
    expect(button).toHaveTextContent(ADD_WORD);
    expect(button.closest("header")).toContainElement(
      screen.getByRole("searchbox", { name: PAGE_SEARCH }),
    );
  });

  it("says when the book has no word", async () => {
    renderBookPage(api.learning.addBook({ title: "Bird Box" }));

    expect(await screen.findByText(NO_WORD_NOTED_IN_BOOK)).toBeInTheDocument();
    expect(screen.getByText("0 words · 0 sightings")).toBeInTheDocument();
  });

  it("stacks the word rows in a single column at 390 px", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    await openBook();

    expect(screen.getByRole("list", { name: WORDS_BY_PAGE })).toHaveAttribute(
      "data-layout",
      "narrow",
    );
  });
});
