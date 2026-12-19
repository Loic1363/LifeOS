import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { FRIENDS } from "../../../test/fake-learning-api";
import {
  EXERCISE_DEFINITION,
  SUCCEED_DEFINITION,
  WORK_OUT_AUDIO,
  WORK_OUT_LOOKUP,
} from "../../../test/fake-vocabulary-api";
import {
  SEARCH_WAIT,
  findPanel,
  renderLearning,
  type,
  watchedTheOffice,
  type RenderedLearning,
} from "../../../test/render-learning";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { CHANGE_COVER, COVER_FILE_FIELD, LATEST_WORDS } from "./BookPanel";
import { vocabularyLinkLabel } from "./SeriesLibrary";
import { UNREADABLE_IMAGE } from "./shrink-cover";
import {
  NO_WORD_MATCHES,
  NO_WORD_YET,
  VOCABULARY_SEARCH,
} from "./VocabularyView";
import { OPEN_VOCABULARY } from "./vocabulary-entry-view";
import { TRANSLATION_NOTES } from "./vocabulary-view";
import { PLAY_PRONUNCIATION } from "./WordPanel";

const TODAY = "2026-11-14";

let api: FakeApi;

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function episode(seriesId: number, season: number, number: number) {
  return {
    kind: "episode" as const,
    episodeId: api.learning.episodeId(seriesId, season, number),
  };
}

function seedWorkOut(seriesId: number): number {
  return api.learning.vocabulary.addWord({
    term: "work out",
    phonetic: "/ˌwɝk ˈaʊt/",
    audio: true,
    senses: [
      {
        definition: EXERCISE_DEFINITION,
        translation: "s'entraîner",
        sightings: [
          {
            place: episode(seriesId, 1, 2),
            day: "2026-11-11",
            line: "I'm working out today",
            contextNote: "Dwight, about the gym",
          },
        ],
      },
    ],
  });
}

let rendered: RenderedLearning;

async function openSeries(): Promise<{ id: number; panel: HTMLElement }> {
  const id = watchedTheOffice(api);
  rendered = renderLearning({ view: "series", panel: { kind: "series", id } });
  const panel = await findPanel("The Office");
  await within(panel).findByText("Viewing history");
  return { id, panel };
}

let openedSeriesId = 0;

async function openAddPanel(code = "S1 E2"): Promise<HTMLElement> {
  const { id, panel } = await openSeries();
  openedSeriesId = id;
  fireEvent.click(
    within(panel).getByRole("button", { name: `Add a word met in ${code}` }),
  );
  return findPanel("Add a word");
}

function termField(panel: HTMLElement): HTMLElement {
  return within(panel).getByRole("textbox", { name: "Word or expression" });
}

async function lookUp(panel: HTMLElement, term: string): Promise<void> {
  type(termField(panel), term);
  await within(panel).findAllByRole("radio", {}, SEARCH_WAIT);
}

function choice(panel: HTMLElement, text: string | RegExp): HTMLElement {
  return within(panel).getByRole("radio", { name: text });
}

describe("adding a word from an episode", () => {
  it("names the episode and offers the meanings of the dictionary with their French", async () => {
    const panel = await openAddPanel();

    expect(panel).toHaveTextContent("The Office · S1 E2 · Episode 1.2");
    await lookUp(panel, "work out");

    const meanings = within(panel)
      .getAllByRole("radio")
      .map((radio) => radio.closest("label")?.textContent);
    expect(meanings).toEqual([
      "calculerVerb · (transitive) To calculate.“Can you work out 250 × 12 in your head for me?”",
      `Réussir ; aboutir à une situation satisfaisante.machine translationVerb · ${SUCCEED_DEFINITION}“Are you still seeing John? – No, it didn't work out.”`,
      `s'entraînerVerb · ${EXERCISE_DEFINITION}“John won't be here for a while because he's working out.”`,
      "Write my own meaning",
    ]);
    expect(
      within(panel).queryByRole("button", { name: "Save word" }),
    ).toBeNull();
  });

  it("stores the chosen meaning with the line heard and the context note, on that episode", async () => {
    const panel = await openAddPanel();
    await lookUp(panel, "work out");

    fireEvent.click(choice(panel, /s'entraîner/));
    type(
      within(panel).getByRole("textbox", { name: "Line heard (optional)" }),
      "I'm working out today",
    );
    type(
      within(panel).getByRole("textbox", { name: "Context note (optional)" }),
      "Dwight, about the gym",
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));

    await within(panel).findByText(/Saved “work out”\. Type the next word/);
    expect(api.learning.vocabulary.posted).toEqual([
      {
        term: "work out",
        phonetic: "/ˌwɝk ˈaʊt/",
        pronunciationSource: WORK_OUT_AUDIO,
        sourceUrl: "https://en.wiktionary.org/wiki/work%20out",
        sense: {
          partOfSpeech: "verb",
          definition: EXERCISE_DEFINITION,
          translation: "s'entraîner",
          example: "John won't be here for a while because he's working out.",
          ownNote: null,
          source: "dictionary",
        },
        sighting: {
          place: {
            kind: "episode",
            episodeId: expect.any(Number) as number,
          },
          day: TODAY,
          line: "I'm working out today",
          contextNote: "Dwight, about the gym",
        },
      },
    ]);
    expect(termField(panel)).toHaveValue("");
    expect(api.learning.vocabulary.wordByTerm("work out")).toMatchObject({
      sightingCount: 1,
      senses: [
        {
          translation: "s'entraîner",
          sightings: [
            {
              day: TODAY,
              place: { seriesName: "The Office", season: 1, number: 2 },
            },
          ],
        },
      ],
    });
  });

  it("lets the French of the chosen meaning be rewritten and an own note added", async () => {
    const panel = await openAddPanel();
    await lookUp(panel, "work out");
    fireEvent.click(choice(panel, /Réussir/));

    type(
      within(panel).getByRole("textbox", { name: "French translation" }),
      "bien se passer",
    );
    type(
      within(panel).getByRole("textbox", { name: "Own note (optional)" }),
      "Said of a plan",
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));

    await within(panel).findByText(/Saved “work out”/);
    expect(
      api.learning.vocabulary.wordByTerm("work out")?.senses[0],
    ).toMatchObject({
      definition: SUCCEED_DEFINITION,
      translation: "bien se passer",
      ownNote: "Said of a plan",
      source: "dictionary",
    });
  });

  it("goes back to the series panel, which counts the word on its episode and season", async () => {
    const panel = await openAddPanel();
    await lookUp(panel, "work out");
    fireEvent.click(choice(panel, /s'entraîner/));
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));
    await within(panel).findByText(/Saved “work out”/);

    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    const series = await findPanel("The Office");
    const words = await within(series).findByRole("button", {
      name: "1 word met in S1 E2",
    });
    expect(series).toHaveTextContent("2 of 6 episodes · 1 word");
    expect(series).not.toHaveTextContent("s'entraîner");
    fireEvent.click(words);
    expect(
      within(series).queryByRole("list", { name: "Words met in S1 E2" }),
    ).not.toBeInTheDocument();
    expect(rendered.openedVocabulary()).toEqual({
      kind: "series",
      seriesId: openedSeriesId,
      episodeId: api.learning.episodeId(openedSeriesId, 1, 2),
    });
  });

  it("says when the word typed is a form of another and stores the base form", async () => {
    api.learning.vocabulary.lookups = [
      {
        ...WORK_OUT_LOOKUP,
        term: "working out",
        headword: "work out",
      },
    ];
    const panel = await openAddPanel();
    await lookUp(panel, "working out");

    expect(panel).toHaveTextContent(
      "Showing “work out”, the base form of “working out”.",
    );
    fireEvent.click(choice(panel, /s'entraîner/));
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));

    await within(panel).findByText(/Saved “work out”/);
    expect(api.learning.vocabulary.wordByTerm("working out")).toBeNull();
    expect(api.learning.vocabulary.wordByTerm("work out")).not.toBeNull();
  });

  it("suggests a machine translation for an expression no dictionary knows", async () => {
    const panel = await openAddPanel();
    await lookUp(panel, "pull a prank");

    expect(panel).toHaveTextContent(
      "No dictionary entry for “pull a prank”. Machine translation suggests “faire une farce”.",
    );
    fireEvent.click(choice(panel, "Write my own meaning"));
    expect(
      within(panel).getByRole("textbox", { name: "French translation" }),
    ).toHaveValue("faire une farce");
    expect(
      within(panel).getByRole("button", { name: "Part of speech: Phrase" }),
    ).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));

    await within(panel).findByText(/Saved “pull a prank”/);
    expect(
      api.learning.vocabulary.wordByTerm("pull a prank")?.senses[0],
    ).toMatchObject({
      partOfSpeech: "phrase",
      definition: null,
      translation: "faire une farce",
      source: "own",
    });
  });

  it("says plainly when the translation allowance is used up, and still shows the meanings", async () => {
    api.learning.vocabulary.translation = "allowance_used_up";
    const panel = await openAddPanel();
    await lookUp(panel, "work out");

    expect(panel).toHaveTextContent(TRANSLATION_NOTES.allowance_used_up);
    expect(within(panel).getAllByRole("radio")).toHaveLength(4);
    expect(choice(panel, /No French yet/)).toBeInTheDocument();
    expect(choice(panel, /s'entraîner/)).toBeInTheDocument();

    fireEvent.click(choice(panel, /No French yet/));
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));
    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "Write a French translation or an own note.",
    );
    expect(api.learning.vocabulary.wordCount()).toBe(0);
  });

  it("says when the translator cannot be reached", async () => {
    api.learning.vocabulary.translation = "unavailable";
    const panel = await openAddPanel();
    await lookUp(panel, "work out");

    expect(panel).toHaveTextContent(TRANSLATION_NOTES.unavailable);
  });
});

describe("adding a word without the dictionary", () => {
  it("says the dictionary cannot be reached, offers to try again and to write the meaning by hand", async () => {
    api.learning.vocabulary.dictionaryDown = true;
    const panel = await openAddPanel();
    type(termField(panel), "work out");

    expect(
      await within(panel).findByText(
        "The dictionary can't be reached.",
        {},
        SEARCH_WAIT,
      ),
    ).toBeInTheDocument();
    expect(within(panel).getAllByRole("radio")).toHaveLength(1);

    api.learning.vocabulary.dictionaryDown = false;
    fireEvent.click(within(panel).getByRole("button", { name: "Try again" }));
    await waitFor(() => {
      expect(within(panel).getAllByRole("radio")).toHaveLength(4);
    });
  });

  it("stores a word entered entirely by hand", async () => {
    api.learning.vocabulary.dictionaryDown = true;
    const panel = await openAddPanel();
    type(termField(panel), "work out");
    await within(panel).findByText(
      "The dictionary can't be reached.",
      {},
      SEARCH_WAIT,
    );

    fireEvent.click(choice(panel, "Write my own meaning"));
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));
    expect(
      await within(panel).findByText(
        "Write a French translation or an own note.",
      ),
    ).toBeInTheDocument();
    type(
      within(panel).getByRole("textbox", { name: "French translation" }),
      "bien se passer",
    );
    type(
      within(panel).getByRole("textbox", { name: "Line heard (optional)" }),
      "It didn't work out",
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));

    await within(panel).findByText(/Saved “work out”/);
    expect(api.learning.vocabulary.wordByTerm("work out")).toMatchObject({
      phonetic: null,
      audioUrl: null,
      senses: [
        {
          definition: null,
          translation: "bien se passer",
          source: "own",
          sightings: [{ line: "It didn't work out" }],
        },
      ],
    });
  });
});

describe("adding a word that already exists", () => {
  async function openOnExisting(): Promise<HTMLElement> {
    const id = watchedTheOffice(api);
    seedWorkOut(id);
    renderLearning({ view: "series", panel: { kind: "series", id } });
    const series = await findPanel("The Office");
    fireEvent.click(
      await within(series).findByRole("button", {
        name: "Add a word met in S1 E1",
      }),
    );
    const panel = await findPanel("Add a word");
    type(termField(panel), "Work  Out");
    await within(panel).findByRole("radio", {
      name: new RegExp("Same meaning"),
    });
    return panel;
  }

  it("shows its meanings and asks Same meaning or Other meaning", async () => {
    const panel = await openOnExisting();

    expect(panel).toHaveTextContent("“work out” is already in your vocabulary");
    expect(choice(panel, new RegExp("Same meaning"))).toBeChecked();
    expect(choice(panel, new RegExp("Other meaning"))).not.toBeChecked();
    expect(choice(panel, /s'entraîner/)).toBeInTheDocument();
    expect(within(panel).queryByRole("radio", { name: /calculer/ })).toBeNull();
  });

  it("adds a sighting to the meaning picked with Same meaning", async () => {
    const panel = await openOnExisting();

    fireEvent.click(choice(panel, /s'entraîner/));
    type(
      within(panel).getByRole("textbox", { name: "Line heard (optional)" }),
      "Do you work out?",
    );
    fireEvent.click(
      within(panel).getByRole("button", { name: "Save sighting" }),
    );

    await within(panel).findByText(/Saved “work out”/);
    const word = api.learning.vocabulary.wordByTerm("work out");
    expect(word?.senses).toHaveLength(1);
    expect(word?.senses[0]?.sightings.map((sighting) => sighting.line)).toEqual(
      ["Do you work out?", "I'm working out today"],
    );
  });

  it("adds a new meaning from the dictionary with Other meaning, leaving out the stored one", async () => {
    const panel = await openOnExisting();

    fireEvent.click(choice(panel, new RegExp("Other meaning")));
    await within(panel).findByRole("radio", { name: /calculer/ });
    expect(
      within(panel).queryByRole("radio", { name: /s'entraîner/ }),
    ).toBeNull();
    fireEvent.click(choice(panel, /Réussir/));
    fireEvent.click(
      within(panel).getByRole("button", { name: "Save meaning" }),
    );

    await within(panel).findByText(/Saved “work out”/);
    expect(
      api.learning.vocabulary
        .wordByTerm("work out")
        ?.senses.map((sense) => sense.definition),
    ).toEqual([EXERCISE_DEFINITION, SUCCEED_DEFINITION]);
  });

  it("adds a new meaning by hand with Other meaning", async () => {
    const panel = await openOnExisting();

    fireEvent.click(choice(panel, new RegExp("Other meaning")));
    fireEvent.click(
      await within(panel).findByRole("radio", { name: "Write my own meaning" }),
    );
    type(
      within(panel).getByRole("textbox", { name: "Own note (optional)" }),
      "Said of a plan that turns out well",
    );
    fireEvent.click(
      within(panel).getByRole("button", { name: "Save meaning" }),
    );

    await within(panel).findByText(/Saved “work out”/);
    expect(
      api.learning.vocabulary.wordByTerm("work out")?.senses[1],
    ).toMatchObject({
      source: "own",
      translation: null,
      ownNote: "Said of a plan that turns out well",
    });
  });
});

describe("adding a word from a book", () => {
  it("takes a page and stores the sighting in the book", async () => {
    const bookId = api.learning.addBook({
      title: "Bird Box",
      language: "english",
      pageCount: 305,
    });
    renderLearning({ view: "books", panel: { kind: "book", id: bookId } });
    const book = await findPanel("Bird Box");
    expect(
      await within(book).findByText("No word noted in this book yet."),
    ).toBeInTheDocument();

    fireEvent.click(within(book).getByRole("button", { name: "+ Word" }));
    const panel = await findPanel("Add a word");
    expect(panel).toHaveTextContent("Bird Box");
    await lookUp(panel, "awkward");
    fireEvent.click(choice(panel, /embarrassant/));
    type(within(panel).getByRole("textbox", { name: "Page" }), "54");
    type(
      within(panel).getByRole("textbox", { name: "Line read (optional)" }),
      "An awkward silence fell.",
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save word" }));
    await within(panel).findByText(/Saved “awkward”/);
    fireEvent.click(within(panel).getByRole("button", { name: "Done" }));

    const reopened = await findPanel("Bird Box");
    expect(await within(reopened).findByText("p. 54")).toBeInTheDocument();
    expect(reopened).toHaveTextContent("awkwardembarrassant");
    expect(
      api.learning.vocabulary.wordByTerm("awkward")?.senses[0]?.sightings[0]
        ?.place,
    ).toEqual({ kind: "book", bookId, title: "Bird Box", page: 54 });
  });
});

describe("the Vocabulary view", () => {
  function fill(): { office: number; friends: number; book: number } {
    const office = watchedTheOffice(api);
    const friends = api.learning.addSeries(FRIENDS, "in_progress");
    const book = api.learning.addBook({
      title: "Bird Box",
      language: "english",
    });
    api.learning.vocabulary.addWord({
      term: "work out",
      phonetic: "/ˌwɝk ˈaʊt/",
      senses: [
        {
          translation: "s'entraîner",
          sightings: [
            {
              place: episode(office, 1, 2),
              day: "2026-11-11",
              line: "I'm working out today",
            },
            { place: episode(friends, 2, 3), day: "2026-11-09" },
          ],
        },
        {
          translation: "bien se passer",
          source: "own",
          sightings: [{ place: episode(office, 1, 1), day: "2026-11-10" }],
        },
      ],
    });
    api.learning.vocabulary.addWord({
      term: "Awkward",
      senses: [
        {
          translation: "gênant",
          sightings: [{ place: episode(office, 1, 1), day: "2026-11-13" }],
        },
      ],
    });
    api.learning.vocabulary.addWord({
      term: "blindfold",
      senses: [
        {
          translation: "bandeau",
          sightings: [
            {
              place: { kind: "book", bookId: book, page: 12 },
              day: "2026-11-12",
            },
          ],
        },
      ],
    });
    return { office, friends, book };
  }

  async function rows(): Promise<readonly (string | null)[]> {
    const list = await screen.findByRole("list", { name: "Vocabulary" });
    return within(list)
      .getAllByRole("listitem")
      .map((item) => within(item).getByRole("button").textContent);
  }

  function pick(menu: string, option: string): void {
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(`^${menu}:`) }),
    );
    fireEvent.click(screen.getByRole("option", { name: option }));
  }

  it("lists every word with its French meanings, its latest sighting and how often it was met", async () => {
    fill();
    renderLearning({ view: "vocabulary", panel: null });

    expect(await rows()).toEqual(["Awkward", "blindfold", "work out"]);
    const workOut = screen
      .getByRole("button", { name: "work out" })
      .closest("li");
    expect(workOut).toHaveTextContent("/ˌwɝk ˈaʊt/");
    expect(workOut).toHaveTextContent("s'entraîner · bien se passer");
    expect(workOut).toHaveTextContent("“I'm working out today”");
    expect(workOut).toHaveTextContent("The Office S1 E2 · 11 Nov 2026");
    expect(workOut).toHaveTextContent("Met 3 times");
    expect(
      screen.getByRole("button", { name: "blindfold" }).closest("li"),
    ).toHaveTextContent("Bird Box, p. 12 · 12 Nov 2026Met once");
    expect(screen.getByText("3 words")).toBeInTheDocument();
  });

  it("sorts by recent, alphabetical or most met", async () => {
    fill();
    renderLearning({ view: "vocabulary", panel: null });
    await rows();

    pick("Sort", "A to Z");
    await waitFor(async () => {
      expect(await rows()).toEqual(["Awkward", "blindfold", "work out"]);
    });
    pick("Sort", "Most met");
    await waitFor(async () => {
      expect(await rows()).toEqual(["work out", "Awkward", "blindfold"]);
    });
  });

  it("filters by series, then season, then episode, or by book", async () => {
    fill();
    renderLearning({ view: "vocabulary", panel: null });
    await rows();
    expect(screen.queryByRole("button", { name: /^Season:/ })).toBeNull();

    pick("Met in", "Friends");
    await waitFor(async () => {
      expect(await rows()).toEqual(["work out"]);
    });
    expect(screen.getByText("1 of 3 words")).toBeInTheDocument();

    pick("Met in", "The Office");
    await waitFor(async () => {
      expect(await rows()).toEqual(["Awkward", "work out"]);
    });
    pick("Season", "Season 1");
    pick("Episode", "E2 · Episode 1.2");
    await waitFor(async () => {
      expect(await rows()).toEqual(["work out"]);
    });

    pick("Met in", "Bird Box");
    await waitFor(async () => {
      expect(await rows()).toEqual(["blindfold"]);
    });
    expect(screen.queryByRole("button", { name: /^Season:/ })).toBeNull();
  });

  it("opens the vocabulary page of the series or the book it is filtered on", async () => {
    const { office, book } = fill();
    const view = renderLearning({ view: "vocabulary", panel: null });
    await rows();
    expect(
      screen.queryByRole("button", { name: OPEN_VOCABULARY }),
    ).not.toBeInTheDocument();

    pick("Met in", "The Office");
    fireEvent.click(screen.getByRole("button", { name: OPEN_VOCABULARY }));
    expect(view.openedVocabulary()).toEqual({
      kind: "series",
      seriesId: office,
      episodeId: null,
    });

    pick("Season", "Season 1");
    pick("Episode", "E2 · Episode 1.2");
    fireEvent.click(screen.getByRole("button", { name: OPEN_VOCABULARY }));
    expect(view.openedVocabulary()).toEqual({
      kind: "series",
      seriesId: office,
      episodeId: api.learning.episodeId(office, 1, 2),
    });

    pick("Met in", "Bird Box");
    fireEvent.click(screen.getByRole("button", { name: OPEN_VOCABULARY }));
    expect(view.openedVocabulary()).toEqual({ kind: "book", bookId: book });
  });

  it("searches the words and their meanings", async () => {
    fill();
    renderLearning({ view: "vocabulary", panel: null });
    await rows();

    type(screen.getByRole("searchbox", { name: VOCABULARY_SEARCH }), "passer");
    await waitFor(async () => {
      expect(await rows()).toEqual(["work out"]);
    }, SEARCH_WAIT);

    type(screen.getByRole("searchbox", { name: VOCABULARY_SEARCH }), "zzz");
    expect(
      await screen.findByText(NO_WORD_MATCHES, {}, SEARCH_WAIT),
    ).toBeInTheDocument();
  });

  it("invites to add a word when the vocabulary is empty", async () => {
    renderLearning({ view: "vocabulary", panel: null });

    expect(await screen.findByText(NO_WORD_YET)).toBeInTheDocument();
  });

  it("is a list at 390 px and opens the word panel", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    fill();
    const { location } = renderLearning({ view: "vocabulary", panel: null });

    const list = await screen.findByRole("list", { name: "Vocabulary" });
    expect(list).toHaveAttribute("data-layout", "narrow");
    fireEvent.click(within(list).getByRole("button", { name: "blindfold" }));

    expect(location()).toMatchObject({
      view: "vocabulary",
      panel: { kind: "word" },
    });
    expect(await findPanel("blindfold")).toHaveAttribute(
      "data-layout",
      "narrow",
    );
  });
});

describe("the word panel", () => {
  async function openWorkOut(): Promise<{
    panel: HTMLElement;
    office: number;
    location: () => unknown;
  }> {
    const office = watchedTheOffice(api);
    const friends = api.learning.addSeries(FRIENDS, "in_progress");
    const wordId = api.learning.vocabulary.addWord({
      term: "work out",
      phonetic: "/ˌwɝk ˈaʊt/",
      audio: true,
      senses: [
        {
          definition: EXERCISE_DEFINITION,
          translation: "s'entraîner",
          example: "Do you work out?",
          sightings: [
            {
              place: episode(office, 1, 2),
              day: "2026-11-11",
              line: "I'm working out today",
              contextNote: "Dwight, about the gym",
            },
            { place: episode(friends, 2, 3), day: "2026-11-09" },
          ],
        },
        {
          partOfSpeech: "phrase",
          translation: "bien se passer",
          ownNote: "Said of a plan",
          source: "own",
          sightings: [{ place: episode(office, 1, 1), day: "2026-11-10" }],
        },
      ],
    });
    const { location } = renderLearning({
      view: "vocabulary",
      panel: { kind: "word", id: wordId },
    });
    const panel = await findPanel("work out");
    await within(panel).findByText("s'entraîner");
    return { panel, office, location };
  }

  function senseCard(panel: HTMLElement, title: string): HTMLElement {
    const card = within(panel)
      .getByRole("heading", { name: title })
      .closest("section");
    if (card === null) {
      throw new Error(`No meaning titled ${title}`);
    }
    return card;
  }

  it("shows the term, its phonetics, its meanings with their source, and every sighting", async () => {
    const { panel } = await openWorkOut();

    expect(panel).toHaveTextContent("/ˌwɝk ˈaʊt/");
    expect(panel).toHaveTextContent("Met 3 times · last in The Office S1 E2");
    expect(panel).toHaveTextContent(
      "Also met in The Office S1 E1, Friends S2 E3",
    );
    const exercise = senseCard(panel, "s'entraîner");
    expect(exercise).toHaveTextContent("Verb · Dictionary");
    expect(exercise).toHaveTextContent(EXERCISE_DEFINITION);
    expect(exercise).toHaveTextContent("“Do you work out?”");
    expect(exercise).toHaveTextContent(
      "The Office · S1 E2 · Episode 1.211 Nov 2026“I'm working out today”Dwight, about the gym",
    );
    expect(exercise).toHaveTextContent(
      "Friends · S2 E3 · Episode 2.39 Nov 2026",
    );
    const own = senseCard(panel, "bien se passer");
    expect(own).toHaveTextContent("Phrase · Own");
    expect(own).toHaveTextContent("Said of a plan");
  });

  it("plays the stored pronunciation", async () => {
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
    const { panel } = await openWorkOut();

    fireEvent.click(
      within(panel).getByRole("button", { name: PLAY_PRONUNCIATION }),
    );

    expect(played).toHaveLength(1);
    expect(played[0]).toMatch(/^\/api\/learning\/pronunciations\/\d+$/);
  });

  it("links a sighting to its series", async () => {
    const { panel, office, location } = await openWorkOut();

    fireEvent.click(
      within(panel).getByRole("button", {
        name: "The Office · S1 E2 · Episode 1.2",
      }),
    );

    expect(location()).toEqual({
      view: "series",
      panel: { kind: "series", id: office },
    });
    expect(await findPanel("The Office")).toBeInTheDocument();
  });

  it("edits a meaning, which becomes an own meaning once its French is rewritten", async () => {
    const { panel } = await openWorkOut();
    const exercise = senseCard(panel, "s'entraîner");

    fireEvent.click(
      within(exercise).getByRole("button", { name: "Edit meaning" }),
    );
    type(
      within(exercise).getByRole("textbox", { name: "French translation" }),
      "faire du sport",
    );
    type(
      within(exercise).getByRole("textbox", { name: "Own note" }),
      "à la salle",
    );
    fireEvent.click(
      within(exercise).getByRole("button", { name: "Save meaning" }),
    );

    const edited = await waitFor(() => senseCard(panel, "faire du sport"));
    expect(edited).toHaveTextContent("Verb · Own");
    expect(edited).toHaveTextContent("à la salle");
  });

  it("refuses a meaning left without French and without note", async () => {
    const { panel } = await openWorkOut();
    const exercise = senseCard(panel, "s'entraîner");
    fireEvent.click(
      within(exercise).getByRole("button", { name: "Edit meaning" }),
    );

    type(
      within(exercise).getByRole("textbox", { name: "French translation" }),
      " ",
    );
    fireEvent.click(
      within(exercise).getByRole("button", { name: "Save meaning" }),
    );

    expect(within(exercise).getByRole("alert")).toHaveTextContent(
      "Write a French translation or an own note.",
    );
  });

  it("deletes a sighting at once", async () => {
    const { panel } = await openWorkOut();

    fireEvent.click(
      within(panel).getByRole("button", {
        name: "Delete the sighting in Friends S2 E3 on 9 Nov 2026",
      }),
    );

    await waitFor(() => {
      expect(panel).toHaveTextContent("Met 2 times");
    });
    expect(panel).not.toHaveTextContent("Friends");
  });

  it("removes a meaning with its sightings after a confirmation in the page", async () => {
    const { panel } = await openWorkOut();
    const exercise = senseCard(panel, "s'entraîner");

    fireEvent.click(
      within(exercise).getByRole("button", { name: "Remove meaning" }),
    );
    expect(within(exercise).getByRole("alert")).toHaveTextContent(
      "Remove this meaning and its 2 sightings?",
    );
    fireEvent.click(within(exercise).getByRole("button", { name: "Cancel" }));
    expect(within(exercise).queryByRole("alert")).toBeNull();

    fireEvent.click(
      within(exercise).getByRole("button", { name: "Remove meaning" }),
    );
    fireEvent.click(within(exercise).getByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(
        within(panel).queryByRole("heading", { name: "s'entraîner" }),
      ).toBeNull();
    });
    expect(panel).toHaveTextContent("Met once");
  });

  it("removes the word with its last meaning, and the confirmation says so", async () => {
    const { panel, location } = await openWorkOut();
    const own = senseCard(panel, "bien se passer");
    fireEvent.click(
      within(own).getByRole("button", { name: "Remove meaning" }),
    );
    expect(within(own).getByRole("alert")).toHaveTextContent(
      "Remove this meaning and its sighting?",
    );
    fireEvent.click(within(own).getByRole("button", { name: "Remove" }));
    await waitFor(() => {
      expect(
        within(panel).queryByRole("heading", { name: "bien se passer" }),
      ).toBeNull();
    });
    expect(api.learning.vocabulary.wordCount()).toBe(1);

    const last = senseCard(panel, "s'entraîner");
    fireEvent.click(
      within(last).getByRole("button", { name: "Remove meaning" }),
    );
    expect(within(last).getByRole("alert")).toHaveTextContent(
      'Remove this meaning and the word "work out"?',
    );
    fireEvent.click(within(last).getByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(location()).toEqual({ view: "vocabulary", panel: null });
    });
    expect(api.learning.vocabulary.wordCount()).toBe(0);
    expect(await screen.findByText(NO_WORD_YET)).toBeInTheDocument();
  });

  it("edits the day, the line and the context note of a sighting, and keeps its episode", async () => {
    const { panel } = await openWorkOut();

    fireEvent.click(
      within(panel).getByRole("button", {
        name: "Edit the sighting in The Office S1 E2 on 11 Nov 2026",
      }),
    );
    const editor = within(panel).getByRole("group", {
      name: "Sighting in The Office S1 E2",
    });
    expect(within(editor).queryByRole("textbox", { name: "Page" })).toBeNull();
    expect(
      within(editor).getByRole("textbox", { name: "Line heard (optional)" }),
    ).toHaveValue("I'm working out today");
    expect(within(editor).getByLabelText("Day")).toHaveValue("2026-11-11");
    expect(within(editor).getByLabelText("Day")).toHaveAttribute("max", TODAY);

    fireEvent.change(within(editor).getByLabelText("Day"), {
      target: { value: "2026-11-08" },
    });
    fireEvent.change(
      within(editor).getByRole("textbox", { name: "Line heard (optional)" }),
      { target: { value: "I worked out this morning" } },
    );
    fireEvent.change(
      within(editor).getByRole("textbox", { name: "Context note (optional)" }),
      { target: { value: "  " } },
    );
    fireEvent.click(
      within(editor).getByRole("button", { name: "Save sighting" }),
    );

    expect(
      await within(panel).findByText("“I worked out this morning”"),
    ).toBeInTheDocument();
    expect(api.learning.vocabulary.sightingEdits).toEqual([
      {
        day: "2026-11-08",
        line: "I worked out this morning",
        contextNote: null,
        page: null,
      },
    ]);
    expect(panel).not.toHaveTextContent("Dwight, about the gym");
    expect(
      within(panel).getByRole("button", {
        name: "Edit the sighting in The Office S1 E2 on 8 Nov 2026",
      }),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("group", { name: /^Sighting in/ }),
    ).toBeNull();
  });

  it("leaves a sighting as it was on Cancel", async () => {
    const { panel } = await openWorkOut();

    fireEvent.click(
      within(panel).getByRole("button", {
        name: "Edit the sighting in The Office S1 E2 on 11 Nov 2026",
      }),
    );
    const editor = within(panel).getByRole("group", {
      name: "Sighting in The Office S1 E2",
    });
    fireEvent.change(
      within(editor).getByRole("textbox", { name: "Line heard (optional)" }),
      { target: { value: "Something else" } },
    );
    fireEvent.click(within(editor).getByRole("button", { name: "Cancel" }));

    expect(
      within(panel).getByText("“I'm working out today”"),
    ).toBeInTheDocument();
    expect(api.learning.vocabulary.sightingEdits).toEqual([]);
  });

  it("edits the page of a sighting in a book", async () => {
    const bookId = api.learning.addBook({
      title: "Bird Box",
      language: "english",
      pageCount: 305,
    });
    const wordId = api.learning.vocabulary.addWord({
      term: "blindfold",
      senses: [
        {
          translation: "bandeau",
          sightings: [
            {
              place: { kind: "book", bookId, page: 54 },
              day: "2026-11-10",
              line: "She ties the blindfold tighter.",
            },
          ],
        },
      ],
    });
    renderLearning({
      view: "vocabulary",
      panel: { kind: "word", id: wordId },
    });
    const panel = await findPanel("blindfold");

    fireEvent.click(
      await within(panel).findByRole("button", {
        name: "Edit the sighting in Bird Box, p. 54 on 10 Nov 2026",
      }),
    );
    const editor = within(panel).getByRole("group", {
      name: "Sighting in Bird Box, p. 54",
    });
    const page = within(editor).getByRole("textbox", { name: "Page" });
    expect(page).toHaveValue("54");
    expect(
      within(editor).getByRole("textbox", { name: "Line read (optional)" }),
    ).toHaveValue("She ties the blindfold tighter.");
    fireEvent.change(page, { target: { value: "p61" } });
    expect(page).toHaveValue("54");
    fireEvent.change(page, { target: { value: "61" } });
    fireEvent.click(
      within(editor).getByRole("button", { name: "Save sighting" }),
    );

    expect(
      await within(panel).findByRole("button", {
        name: "Edit the sighting in Bird Box, p. 61 on 10 Nov 2026",
      }),
    ).toBeInTheDocument();
    expect(api.learning.vocabulary.sightingEdits).toEqual([
      {
        day: "2026-11-10",
        line: "She ties the blindfold tighter.",
        contextNote: null,
        page: 61,
      },
    ]);
  });

  it("removes the word with everything after a confirmation in the page", async () => {
    const { panel, location } = await openWorkOut();

    fireEvent.click(within(panel).getByRole("button", { name: "Remove word" }));
    expect(within(panel).getByRole("alert")).toHaveTextContent(
      'Remove "work out" with its 2 meanings and 3 sightings?',
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(location()).toEqual({ view: "vocabulary", panel: null });
    });
    expect(api.learning.vocabulary.wordCount()).toBe(0);
    expect(await screen.findByText(NO_WORD_YET)).toBeInTheDocument();
  });
});

describe("opening the vocabulary page", () => {
  it("is offered by the series panel, and by the word count of a season, on its first episode with words", async () => {
    const id = watchedTheOffice(api);
    seedWorkOut(id);
    const view = renderLearning({
      view: "series",
      panel: { kind: "series", id },
    });
    const panel = await findPanel("The Office");

    fireEvent.click(
      await within(panel).findByRole("button", { name: OPEN_VOCABULARY }),
    );
    expect(view.openedVocabulary()).toEqual({
      kind: "series",
      seriesId: id,
      episodeId: null,
    });

    fireEvent.click(
      within(panel).getByRole("button", { name: "1 word met in Season 1" }),
    );
    expect(view.openedVocabulary()).toEqual({
      kind: "series",
      seriesId: id,
      episodeId: api.learning.episodeId(id, 1, 2),
    });
    expect(
      within(panel).queryByRole("button", { name: /met in Season 2/ }),
    ).not.toBeInTheDocument();
  });

  it("is offered by the library tile of a series that has words, and only by it", async () => {
    const office = watchedTheOffice(api);
    api.learning.addSeries(FRIENDS, "in_progress");
    seedWorkOut(office);
    const view = renderLearning();

    const link = await screen.findByRole("button", {
      name: vocabularyLinkLabel({ name: "The Office", wordCount: 1 }),
    });
    expect(link).toHaveTextContent("1 word");
    expect(
      screen.queryByRole("button", { name: /met in Friends/ }),
    ).not.toBeInTheDocument();

    fireEvent.click(link);
    expect(view.openedVocabulary()).toEqual({
      kind: "series",
      seriesId: office,
      episodeId: null,
    });
    expect(view.location().panel).toBeNull();
  });

  it("is offered by the library tile on a narrow screen too", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    const office = watchedTheOffice(api);
    seedWorkOut(office);
    renderLearning();

    expect(
      await screen.findByRole("button", { name: "1 word met in The Office" }),
    ).toBeInTheDocument();
  });

  it("is offered by the book panel, which keeps the five latest words", async () => {
    const bookId = api.learning.addBook({
      title: "Bird Box",
      language: "english",
    });
    ["oar", "dread", "blindfold", "creak", "numb", "squint"].forEach(
      (term, index) => {
        api.learning.vocabulary.addWord({
          term,
          senses: [
            {
              translation: `sens de ${term}`,
              sightings: [
                {
                  place: { kind: "book", bookId, page: 100 - index },
                  day: `2026-11-0${String(index + 1)}`,
                },
              ],
            },
          ],
        });
      },
    );
    const view = renderLearning({
      view: "books",
      panel: { kind: "book", id: bookId },
    });
    const panel = await findPanel("Bird Box");

    const latest = await within(panel).findByRole("list", {
      name: LATEST_WORDS,
    });
    expect(
      within(latest)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "p. 95squintsens de squint",
      "p. 96numbsens de numb",
      "p. 97creaksens de creak",
      "p. 98blindfoldsens de blindfold",
      "p. 99dreadsens de dread",
    ]);
    expect(panel).toHaveTextContent("Words6 words");

    fireEvent.click(
      within(panel).getByRole("button", { name: OPEN_VOCABULARY }),
    );
    expect(view.openedVocabulary()).toEqual({ kind: "book", bookId });

    fireEvent.click(within(latest).getByRole("button", { name: "numb" }));
    expect(view.location().panel).toMatchObject({ kind: "word" });
  });
});

describe("removing a series or a book that holds words", () => {
  it("names the sightings that go with a series, and keeps the word", async () => {
    const id = watchedTheOffice(api);
    seedWorkOut(id);
    renderLearning({ view: "series", panel: { kind: "series", id } });
    const panel = await findPanel("The Office");
    await within(panel).findByRole("button", { name: "1 word met in S1 E2" });

    fireEvent.click(
      within(panel).getByRole("button", { name: "Remove series" }),
    );
    expect(within(panel).getByRole("alert")).toHaveTextContent(
      'Remove "The Office", its 2 viewings and its word sighting?',
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(api.learning.seriesCount()).toBe(0);
    });
    expect(api.learning.vocabulary.wordByTerm("work out")).toMatchObject({
      sightingCount: 0,
    });
  });
});

describe("changing the cover of a book", () => {
  async function openBook(): Promise<{ id: number; panel: HTMLElement }> {
    const id = api.learning.addBook({ title: "Bird Box", language: "english" });
    renderLearning({ view: "books", panel: { kind: "book", id } });
    const panel = await findPanel("Bird Box");
    await within(panel).findByRole("button", { name: CHANGE_COVER });
    return { id, panel };
  }

  function choose(panel: HTMLElement, file: File): void {
    fireEvent.change(within(panel).getByLabelText(COVER_FILE_FIELD), {
      target: { files: [file] },
    });
  }

  it("uploads a small image as it is and shows the new cover", async () => {
    vi.stubGlobal("createImageBitmap", () =>
      Promise.resolve({ width: 600, height: 900, close: vi.fn() }),
    );
    const { id, panel } = await openBook();
    const file = new File([new Uint8Array(1200)], "cover.png", {
      type: "image/png",
    });

    choose(panel, file);

    expect(
      await within(panel).findByRole("img", { name: "Cover of Bird Box" }),
    ).toBeInTheDocument();
    expect(api.learning.uploadedCovers).toEqual([
      { bookId: id, type: "image/png", size: 1200 },
    ]);
  });

  it("accepts JPEG, PNG and WebP files", async () => {
    const { panel } = await openBook();

    expect(within(panel).getByLabelText(COVER_FILE_FIELD)).toHaveAttribute(
      "accept",
      "image/jpeg,image/png,image/webp",
    );
  });

  it("says when the file is not an image that can be read, and uploads nothing", async () => {
    vi.stubGlobal("createImageBitmap", () =>
      Promise.reject(new Error("not an image")),
    );
    const { panel } = await openBook();

    choose(panel, new File(["text"], "notes.png", { type: "image/png" }));

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      UNREADABLE_IMAGE,
    );
    expect(api.learning.uploadedCovers).toEqual([]);
  });
});
