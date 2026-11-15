import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import {
  CURRENT_BOOK,
  SEARCH_WAIT,
  findGroup,
  findPanel,
  group,
  groupNames,
  readingBook,
  renderLearning,
  titles,
  type,
  watchedTheOffice,
} from "../../../test/render-learning";
import { BOOK_SEARCH_FAILED, ENTER_BY_HAND } from "./BookSearch";
import { NO_BOOKS } from "./BooksLibrary";

const TODAY = "2026-11-14";
const SEARCH_FIELD = "Search a book to add";

let api: FakeApi;

function searchField(): HTMLElement {
  return screen.getByRole("combobox", { name: SEARCH_FIELD });
}

async function openCurrentBook(): Promise<{ id: number; panel: HTMLElement }> {
  const id = readingBook(api);
  renderLearning({ view: "books", panel: { kind: "book", id } });
  const panel = await findPanel(CURRENT_BOOK);
  await within(panel).findByText("Progress history");
  return { id, panel };
}

function savePage(panel: HTMLElement, page: string): void {
  type(within(panel).getByRole("textbox", { name: "Current page" }), page);
  fireEvent.click(within(panel).getByRole("button", { name: "Save page" }));
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the books library", () => {
  it("groups the books by status, reading first, with authors and pages", async () => {
    readingBook(api);
    api.learning.addBook({
      title: "L'Étranger",
      authors: ["Albert Camus"],
      pageCount: 194,
      status: "finished",
      finishedOn: "2026-10-24",
    });
    api.learning.addBook({ title: "Veiller sur elle", status: "want" });
    renderLearning({ view: "books", panel: null });

    const reading = await findGroup("Reading");
    expect(groupNames()).toEqual(["Reading", "Want to read", "Finished"]);
    expect(reading).toHaveTextContent("Mohamed Mbougar Sarr");
    expect(reading).toHaveTextContent("142 of 448 pages · 31 %");
    expect(group("Finished")).toHaveTextContent("Finished 24 Oct 2026");
    expect(
      within(group("Want to read")).getByRole("img", {
        name: "No cover for Veiller sur elle",
      }),
    ).toHaveTextContent("Veiller sur elle");
    expect(group("Want to read")).toHaveTextContent("Not started");
  });

  it("switches between series and books", async () => {
    watchedTheOffice(api);
    readingBook(api);
    const rendered = renderLearning();
    await findGroup("Watching");

    fireEvent.click(screen.getByRole("radio", { name: "Books" }));

    expect(await findGroup("Reading")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Watching" })).toBeNull();
    expect(rendered.location()).toEqual({ view: "books", panel: null });
  });

  it("invites to search or to enter a book by hand when the shelf is empty", async () => {
    renderLearning({ view: "books", panel: null });
    expect(await screen.findByText(NO_BOOKS)).toBeInTheDocument();
  });
});

describe("searching a book", () => {
  it("finds a book, adds it with its catalog values and opens it", async () => {
    renderLearning({ view: "books", panel: null });
    type(searchField(), "étranger");

    const option = await screen.findByRole("option", {}, SEARCH_WAIT);
    expect(option).toHaveTextContent("L’étrangerAlbert Camus · 1942194 pages");
    fireEvent.click(option);

    const panel = await findPanel("L’étranger");
    expect(panel).toHaveTextContent("Albert Camus · French");
    expect(api.requestsTo("POST", "/api/learning/books").at(-1)?.body).toEqual({
      source: "open_library",
      workKey: "OL1230613W",
      editionKey: "OL58707091M",
      coverId: 15152916,
      title: "L’étranger",
      authors: ["Albert Camus"],
      language: "french",
      pageCount: 194,
    });
  });

  it("asks for the edition in the chosen language", async () => {
    renderLearning({ view: "books", panel: null });
    fireEvent.click(screen.getByRole("radio", { name: "English" }));
    type(searchField(), "veiller");

    await screen.findByRole("option", {}, SEARCH_WAIT);
    expect(
      api.requestsTo("GET", "/api/learning/books/search").at(-1)?.query,
    ).toBe("q=veiller&language=english");
  });

  it("says that the catalog cannot be reached and offers manual entry", async () => {
    readingBook(api);
    api.learning.catalogDown = true;
    renderLearning({ view: "books", panel: null });
    type(searchField(), "camus");

    const alert = await screen.findByRole("alert", {}, SEARCH_WAIT);
    expect(alert).toHaveTextContent(BOOK_SEARCH_FAILED);
    expect(
      screen.getAllByRole("button", { name: ENTER_BY_HAND }).length,
    ).toBeGreaterThanOrEqual(2);
    expect(titles(group("Reading"))).toEqual([CURRENT_BOOK]);
  });

  it("enters a missing book by hand: title, authors, language and page count", async () => {
    renderLearning({ view: "books", panel: null });
    fireEvent.click(screen.getByRole("button", { name: ENTER_BY_HAND }));
    const form = await findPanel("Add a book by hand");

    fireEvent.click(within(form).getByRole("button", { name: "Add book" }));
    expect(within(form).getByText("A book needs a title.")).toBeInTheDocument();
    expect(api.requestsTo("POST", "/api/learning/books")).toHaveLength(0);

    type(
      within(form).getByRole("textbox", { name: "Title" }),
      "Veiller sur elle",
    );
    type(
      within(form).getByRole("textbox", { name: "Authors" }),
      "Jean-Baptiste Andrea, A second author",
    );
    fireEvent.click(within(form).getByRole("radio", { name: "English" }));
    type(within(form).getByRole("textbox", { name: "Page count" }), "580");
    fireEvent.click(within(form).getByRole("button", { name: "Add book" }));

    const panel = await findPanel("Veiller sur elle");
    expect(api.requestsTo("POST", "/api/learning/books").at(-1)?.body).toEqual({
      source: "manual",
      title: "Veiller sur elle",
      authors: ["Jean-Baptiste Andrea", "A second author"],
      language: "english",
      pageCount: 580,
    });
    expect(panel).toHaveTextContent("580 pages");
    expect(titles(await findGroup("Want to read"))).toEqual([
      "Veiller sur elle",
    ]);
  });
});

describe("the book panel", () => {
  it("shows the cover, the page count, the status and the progress history with pages read", async () => {
    const { panel } = await openCurrentBook();

    expect(panel).toHaveTextContent("Mohamed Mbougar Sarr · French");
    expect(panel).toHaveTextContent("142 of 448 pages · 31 %");
    expect(panel).toHaveTextContent("Started 8 Nov 2026");
    expect(
      within(panel).getByRole("button", { name: "Status: Reading" }),
    ).toBeInTheDocument();
    expect(panel).toHaveTextContent("Progress history2 entries");
    expect(panel).toHaveTextContent("12 Nov 2026Page 14230 pages read");
    expect(panel).toHaveTextContent("8 Nov 2026Page 112112 pages read");
    expect(
      within(panel).getByRole("img", { name: `No cover for ${CURRENT_BOOK}` }),
    ).toBeInTheDocument();
  });

  it("enters the current page on the log day and derives the pages read", async () => {
    const { id, panel } = await openCurrentBook();

    savePage(panel, "172");

    await waitFor(() => {
      expect(panel).toHaveTextContent("14 Nov 2026Page 17230 pages read");
    });
    expect(panel).toHaveTextContent("172 of 448 pages · 38 %");
    expect(
      api
        .requestsTo(
          "PUT",
          `/api/learning/books/${String(id)}/progress/${TODAY}`,
        )
        .at(-1)?.body,
    ).toEqual({ page: 172 });
  });

  it("enters a page on an earlier day", async () => {
    const { panel } = await openCurrentBook();

    fireEvent.change(within(panel).getByLabelText("Day of the reading"), {
      target: { value: "2026-11-10" },
    });
    savePage(panel, "130");

    await waitFor(() => {
      expect(panel).toHaveTextContent("10 Nov 2026Page 13018 pages read");
    });
    expect(panel).toHaveTextContent("12 Nov 2026Page 14212 pages read");
  });

  it("says why a page out of order is refused", async () => {
    const { panel } = await openCurrentBook();

    savePage(panel, "100");

    expect(
      await within(panel).findByText(
        "The page must not be below page 142, entered on 2026-11-12.",
      ),
    ).toBeInTheDocument();
    expect(panel).toHaveTextContent("Progress history2 entries");
  });

  it("finishes the book when the last page is entered", async () => {
    const { panel } = await openCurrentBook();

    savePage(panel, "448");

    expect(
      await within(panel).findByRole("button", { name: "Status: Finished" }),
    ).toBeInTheDocument();
    expect(panel).toHaveTextContent("8 Nov 2026 to 14 Nov 2026");
    expect(titles(await findGroup("Finished"))).toEqual([CURRENT_BOOK]);
  });

  it("marks the book finished on the log day, recording its last page", async () => {
    const { id, panel } = await openCurrentBook();

    fireEvent.click(
      within(panel).getByRole("button", { name: "Mark finished" }),
    );

    expect(
      await within(panel).findByRole("button", { name: "Status: Finished" }),
    ).toBeInTheDocument();
    expect(
      api.requestsTo("PUT", `/api/learning/books/${String(id)}`).at(-1)?.body,
    ).toMatchObject({ status: "finished", day: TODAY });
    expect(panel).toHaveTextContent("14 Nov 2026Page 448306 pages read");
    expect(
      within(panel).queryByRole("button", { name: "Mark finished" }),
    ).not.toBeInTheDocument();
  });

  it("edits and deletes a progress entry, and the pages read follow", async () => {
    const { panel } = await openCurrentBook();

    fireEvent.click(
      within(panel).getByRole("button", {
        name: "Edit the page of 8 Nov 2026",
      }),
    );
    type(
      within(panel).getByRole("textbox", {
        name: "Page reached on 8 Nov 2026",
      }),
      "100",
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(panel).toHaveTextContent("8 Nov 2026Page 100100 pages read");
    });
    expect(panel).toHaveTextContent("12 Nov 2026Page 14242 pages read");

    fireEvent.click(
      within(panel).getByRole("button", {
        name: "Delete the page of 8 Nov 2026",
      }),
    );
    await waitFor(() => {
      expect(panel).toHaveTextContent("12 Nov 2026Page 142142 pages read");
    });
    expect(panel).toHaveTextContent("Progress history1 entry");
  });

  it("shows a page without a percentage when the page count is unknown, and lets it be set", async () => {
    const id = api.learning.addBook(
      { title: "Veiller sur elle", authors: ["Jean-Baptiste Andrea"] },
      { "2026-11-12": 142 },
    );
    renderLearning({ view: "books", panel: { kind: "book", id } });
    const panel = await findPanel("Veiller sur elle");
    await within(panel).findByText("Progress history");

    expect(panel).toHaveTextContent("Current pagePage 142");
    expect(panel).not.toHaveTextContent("%");

    type(within(panel).getByRole("textbox", { name: "Page count" }), "580");
    fireEvent.click(
      within(panel).getByRole("button", { name: "Save details" }),
    );

    await waitFor(() => {
      expect(panel).toHaveTextContent("Current page142 of 580 pages · 24 %");
    });
  });

  it("removes the book after a confirmation that names its progress entries", async () => {
    const { panel } = await openCurrentBook();

    fireEvent.click(within(panel).getByRole("button", { name: "Remove book" }));
    expect(within(panel).getByRole("alert")).toHaveTextContent(
      `Remove "${CURRENT_BOOK}" and its 2 progress entries?`,
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Remove" }));

    expect(await screen.findByText(NO_BOOKS)).toBeInTheDocument();
    expect(api.learning.bookCount()).toBe(0);
  });
});
