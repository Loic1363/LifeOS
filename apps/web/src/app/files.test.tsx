import {
  act,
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
import {
  fileEntry,
  FILES_PASSWORD,
  folderEntry,
  MODIFIED_AT,
} from "../../test/fake-files-api";
import { NARROW_VIEWPORT_WIDTH, setViewportWidth } from "../../test/viewport";
import { createDataClient } from "../data";
import { filesHref, filesLocationOf } from "./FilesRoute";
import { appRoutes } from "./routes";

const TODAY = "2026-11-19";
const MODIFIED_MILLISECONDS = String(Date.parse(MODIFIED_AT));
const VIEW_KEY = "lifeos.files.view";

let api: FakeApi;

type Router = ReturnType<typeof createMemoryRouter>;

function renderAt(path: string): Router {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders client={createDataClient({ retries: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

function addressOf(router: Router): string {
  return `${router.state.location.pathname}${router.state.location.search}`;
}

function seed(): void {
  api.files.add(
    folderEntry("Photos"),
    folderEntry("Documents"),
    fileEntry("notes.txt", 2048, "2026-11-10T09:00:00.000Z"),
    fileEntry("report.pdf", 5 * 1024 ** 2, "2026-11-12T09:00:00.000Z"),
    fileEntry("clip.mp4", 80 * 1024 ** 2, "2026-11-14T09:00:00.000Z"),
    fileEntry("song.mp3", 4 * 1024 ** 2),
    fileEntry("backup.zip", 900),
    fileEntry(".secret", 10),
    fileEntry("Photos/a-beach.jpg", 2_400_000),
    fileEntry("Photos/b-city.jpg", 1_200_000),
    fileEntry("Photos/c-raw.heic", 3_000_000),
    fileEntry("Photos/readme.txt", 12),
    folderEntry("Photos/2026"),
    fileEntry("Photos/2026/beach-party.jpg", 500),
  );
  api.files.texts.set("notes.txt", "Buy milk\nCall the plumber");
}

async function table(name = "Files"): Promise<HTMLElement> {
  return screen.findByRole("grid", { name });
}

function listedNames(grid: HTMLElement): string[] {
  return within(grid)
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.querySelectorAll("td")[1]?.textContent ?? "");
}

function rowOf(grid: HTMLElement, name: string): HTMLElement {
  const row = within(grid).getByText(name).closest("tr");
  if (row === null) {
    throw new Error(`No row holds "${name}"`);
  }
  return row;
}

function check(grid: HTMLElement, name: string, shiftKey = false): void {
  fireEvent.click(within(grid).getByLabelText(`Select ${name}`), { shiftKey });
}

function checkedNames(grid: HTMLElement): string[] {
  return within(grid)
    .getAllByRole("row")
    .filter((row) => row.getAttribute("aria-selected") === "true")
    .map((row) => row.querySelectorAll("td")[1]?.textContent ?? "");
}

function toolbar(): HTMLElement {
  return screen.getByRole("toolbar", { name: "Files actions" });
}

function tool(name: string): HTMLElement {
  return within(toolbar()).getByRole("button", { name });
}

function status(): HTMLElement {
  return screen.getByRole("group", { name: "Folder status" });
}

function mainView(): HTMLElement {
  const view = document.querySelector<HTMLElement>("[data-main-view]");
  if (view === null) {
    throw new Error("The main view is not shown");
  }
  return view;
}

function menuItems(): HTMLElement[] {
  return [
    ...screen
      .getByRole("menu")
      .querySelectorAll<HTMLElement>('[role^="menuitem"]'),
  ];
}

function menuLabels(): string[] {
  return menuItems().map((item) => item.textContent);
}

function chooseInMenu(name: string | RegExp): void {
  const wanted = menuItems().find((item) =>
    typeof name === "string"
      ? item.textContent === name
      : name.test(item.textContent),
  );
  if (wanted === undefined) {
    throw new Error(`The menu has no "${String(name)}"`);
  }
  fireEvent.click(wanted);
}

function navigationPane(): HTMLElement {
  return screen.getByRole("navigation", { name: "Navigation pane" });
}

function storedView(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(VIEW_KEY) ?? "{}") as Record<
    string,
    unknown
  >;
}

function bodiesTo(path: string, method = "POST"): unknown[] {
  return api.requestsTo(method, path).map((request) => request.body);
}

function queriesTo(path: string): string[] {
  return api.requestsTo("GET", path).map((request) => request.query);
}

interface FakeTransfer {
  types: string[];
  files: File[];
  items: { kind: string; getAsFile: () => File }[];
  dropEffect: string;
  effectAllowed: string;
  setData: (type: string, value: string) => void;
  getData: (type: string) => string;
}

function transferOf(files: File[] = []): FakeTransfer {
  const data = new Map<string, string>();
  const transfer: FakeTransfer = {
    types: files.length > 0 ? ["Files"] : [],
    files,
    items: files.map((file) => ({ kind: "file", getAsFile: () => file })),
    dropEffect: "none",
    effectAllowed: "none",
    setData: (type, value) => {
      data.set(type, value);
      transfer.types = [...data.keys()];
    },
    getData: (type) => data.get(type) ?? "",
  };
  return transfer;
}

const fileOf = (name: string, content = "0123456789"): File =>
  new File([content], name);

function downloads(): string[] {
  const clicked: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push(this.getAttribute("href") ?? "");
  });
  return clicked;
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-19T18:30:00+01:00"),
  });
  api = new FakeApi(TODAY);
  api.install();
  window.localStorage.clear();
  seed();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the address of Files", () => {
  it("reads the folder, the view, the search, its scope and the preview", () => {
    expect(filesLocationOf(undefined, new URLSearchParams())).toEqual({
      path: "",
      view: "folder",
      query: "",
      scope: "drive",
      preview: null,
    });
    expect(
      filesLocationOf(
        "Photos/2026/",
        new URLSearchParams("q=%20beach%20&scope=folder&preview=a.jpg"),
      ),
    ).toEqual({
      path: "Photos/2026",
      view: "folder",
      query: "beach",
      scope: "folder",
      preview: "a.jpg",
    });
    expect(
      filesLocationOf(undefined, new URLSearchParams("view=trash")).view,
    ).toBe("trash");
  });

  it("searches the whole drive unless the address says this folder", () => {
    expect(
      filesLocationOf("Photos", new URLSearchParams("q=beach")).scope,
    ).toBe("drive");
    expect(
      filesLocationOf("Photos", new URLSearchParams("q=beach&scope=all")).scope,
    ).toBe("drive");
    expect(
      filesLocationOf("Photos", new URLSearchParams("scope=folder")).scope,
    ).toBe("drive");
  });

  it("writes it back, encoding each folder name", () => {
    const folder = {
      path: "",
      view: "folder",
      query: "",
      scope: "drive",
      preview: null,
    } as const;
    expect(filesHref(folder)).toBe("/files");
    expect(filesHref({ ...folder, path: "Photos/été #1" })).toBe(
      "/files/Photos/%C3%A9t%C3%A9%20%231",
    );
    expect(filesHref({ ...folder, path: "Photos", query: "sea" })).toBe(
      "/files/Photos?q=sea",
    );
    expect(
      filesHref({ ...folder, path: "Photos", query: "sea", scope: "folder" }),
    ).toBe("/files/Photos?q=sea&scope=folder");
    expect(filesHref({ ...folder, scope: "folder" })).toBe("/files");
    expect(filesHref({ ...folder, view: "trash" })).toBe("/files?view=trash");
  });
});

describe("Files, closed", () => {
  it('sits first in the "Others" group of the sidebar and opens at /files', async () => {
    api.files.unlocked = true;
    const router = renderAt("/");
    const sidebar = screen.getByRole("navigation", { name: "Main" });
    const others = within(sidebar).getByRole("region", { name: "Others" });

    expect(
      within(others)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Files", "Style guide", "Settings"]);
    expect(
      within(sidebar)
        .getAllByRole("region")
        .map((group) => group.getAttribute("aria-labelledby"))
        .filter((label) => label === null),
    ).toEqual([]);
    fireEvent.click(within(others).getByRole("link", { name: "Files" }));
    expect(addressOf(router)).toBe("/files");
    await table();
    expect(within(others).getByRole("link", { name: "Files" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it('says "Files are not set up" without a drive on the server', async () => {
    api.files.configured = false;
    renderAt("/files");

    expect(
      await screen.findByRole("heading", { name: "Files are not set up" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Files password")).toBeNull();
  });

  it("sends to Settings while no password protects the files", async () => {
    api.files.password = null;
    const router = renderAt("/files");

    expect(
      await screen.findByRole("heading", { name: "Set a Files password" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open Settings" }));
    expect(addressOf(router)).toBe("/settings");
  });

  it("asks for the password and reads nothing of the drive before it", async () => {
    renderAt("/files/Photos");

    expect(
      await screen.findByRole("heading", { name: "Files are locked" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Files password")).toHaveFocus();
    expect(screen.getByRole("button", { name: "Unlock" })).toBeDisabled();
    expect(
      api.requests.filter((request) => request.path.startsWith("/api/files/")),
    ).toEqual([]);
  });

  it("refuses a wrong password, then opens the folder with the right one", async () => {
    renderAt("/files/Photos");
    const field = await screen.findByLabelText("Files password");

    fireEvent.change(field, { target: { value: "wrong one" } });
    fireEvent.click(screen.getByRole("button", { name: "Unlock" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Wrong password",
    );
    expect(field).toHaveValue("");

    fireEvent.change(field, { target: { value: FILES_PASSWORD } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(listedNames(await table())).toEqual([
      "2026",
      "a-beach.jpg",
      "b-city.jpg",
      "c-raw.heic",
      "readme.txt",
    ]);
    expect(bodiesTo("/api/files-lock/session")).toEqual([
      { password: "wrong one" },
      { password: FILES_PASSWORD },
    ]);
  });

  it("says how long to wait after too many wrong passwords", async () => {
    api.files.retryAfterSeconds = 120;
    renderAt("/files");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many wrong passwords. Try again in 2 min.",
    );
  });

  it("locks again with Lock now", async () => {
    api.files.unlocked = true;
    renderAt("/files");
    await table();

    fireEvent.click(tool("Lock now"));

    expect(
      await screen.findByRole("heading", { name: "Files are locked" }),
    ).toBeInTheDocument();
    expect(api.requestsTo("DELETE", "/api/files-lock/session")).toHaveLength(1);
    expect(api.files.unlocked).toBe(false);
  });

  it("goes back to the lock when the session has ended on the server", async () => {
    api.files.unlocked = true;
    renderAt("/files");
    const grid = await table();

    api.files.unlocked = false;
    fireEvent.click(rowOf(grid, "Photos"));

    expect(
      await screen.findByRole("heading", { name: "Files are locked" }),
    ).toBeInTheDocument();
  });
});

describe("Files, the details view", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("lists folders first with date, type and size, in that order", async () => {
    renderAt("/files");
    const grid = await table();

    expect(
      within(grid)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["", "Name", "Date modified", "Type", "Size"]);
    expect(listedNames(grid)).toEqual([
      "Documents",
      "Photos",
      "backup.zip",
      "clip.mp4",
      "notes.txt",
      "report.pdf",
      "song.mp3",
    ]);
    expect(
      [...rowOf(grid, "report.pdf").querySelectorAll("td")]
        .slice(2, 5)
        .map((cell) => cell.textContent),
    ).toEqual(["12 Nov 2026, 10:00", "PDF document", "5 MB"]);
    expect(rowOf(grid, "Photos").querySelectorAll("td")[4]).toHaveTextContent(
      "—",
    );
  });

  it("sorts by a column, then the other way", async () => {
    renderAt("/files");
    const grid = await table();
    const size = within(grid).getByRole("columnheader", { name: "Size" });

    fireEvent.click(within(size).getByRole("button", { name: "Size" }));
    expect(size).toHaveAttribute("aria-sort", "ascending");
    expect(listedNames(grid).slice(2)).toEqual([
      "backup.zip",
      "notes.txt",
      "song.mp3",
      "report.pdf",
      "clip.mp4",
    ]);

    fireEvent.click(within(size).getByRole("button", { name: "Size" }));
    expect(size).toHaveAttribute("aria-sort", "descending");
    expect(listedNames(grid)[2]).toBe("clip.mp4");
    expect(
      within(grid).getByRole("columnheader", { name: "Name" }),
    ).toHaveAttribute("aria-sort", "none");
  });

  it("sorts from the Sort menu of the toolbar too", async () => {
    renderAt("/files");
    const grid = await table();

    fireEvent.click(tool("Sort"));
    expect(menuLabels()).toEqual([
      "Name",
      "Date modified",
      "Type",
      "Size",
      "Ascending",
      "Descending",
    ]);
    chooseInMenu("Date modified");
    fireEvent.click(tool("Sort"));
    chooseInMenu("Descending");

    expect(
      within(grid).getByRole("columnheader", { name: "Date modified" }),
    ).toHaveAttribute("aria-sort", "descending");
    expect(listedNames(grid).slice(2, 4)).toEqual(["backup.zip", "song.mp3"]);
  });

  it("resizes a column with its handle and remembers the width in this browser", async () => {
    renderAt("/files");
    const grid = await table();
    const handle = within(grid).getByRole("separator", {
      name: "Resize the Name column",
    });

    expect(handle).toHaveAttribute("aria-valuenow", "420");
    fireEvent.keyDown(handle, { key: "ArrowRight" });

    expect(handle).toHaveAttribute("aria-valuenow", "436");
    expect(grid.querySelectorAll("col")[1]).toHaveStyle({ width: "436px" });
    expect(storedView()["columns"]).toMatchObject({ name: 436, size: 96 });
  });

  it("says when the folder is empty", async () => {
    renderAt("/files/Documents");

    expect(
      await screen.findByText(
        "This folder is empty. Drop files here or use Upload.",
      ),
    ).toBeInTheDocument();
  });

  it("offers the way back from a folder that does not exist", async () => {
    const router = renderAt("/files/Nowhere");

    expect(
      await screen.findByRole("heading", { name: "This folder doesn't exist" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Unpin" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Back to Files" }));
    expect(addressOf(router)).toBe("/files");
  });

  it('says "The drive can\'t be reached" and tries again on request', async () => {
    api.files.unreachable = true;
    renderAt("/files");

    expect(
      await screen.findByRole("heading", {
        name: "The drive can't be reached",
      }),
    ).toBeInTheDocument();
    api.files.unreachable = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(listedNames(await table())).toContain("notes.txt");
  });

  it("shows hidden entries on request and remembers it in this browser", async () => {
    renderAt("/files");
    expect(listedNames(await table())).not.toContain(".secret");

    fireEvent.click(tool("Show hidden"));

    await waitFor(async () => {
      expect(listedNames(await table())).toContain(".secret");
    });
    expect(tool("Show hidden")).toHaveAttribute("aria-pressed", "true");
    expect(queriesTo("/api/files/entries").at(-1)).toContain("hidden=true");
    expect(storedView()).toMatchObject({ layout: "details", showHidden: true });
  });

  it("switches to large icons with thumbnails for pictures and icons for the rest", async () => {
    renderAt("/files/Photos");
    await table();

    fireEvent.click(tool("View"));
    expect(menuLabels()).toEqual(["Details", "Large icons", "Navigation pane"]);
    chooseInMenu("Large icons");

    const grid = await screen.findByRole("listbox", { name: "Files" });
    const tiles = within(grid).getAllByRole("option");
    expect(tiles.map((tile) => tile.getAttribute("title"))).toEqual([
      "2026",
      "a-beach.jpg",
      "b-city.jpg",
      "c-raw.heic",
      "readme.txt",
    ]);
    expect(
      tiles.map((tile) => tile.querySelector("img")?.getAttribute("src")),
    ).toEqual([
      undefined,
      `/api/files/thumbnail?path=Photos%2Fa-beach.jpg&v=2400000-${MODIFIED_MILLISECONDS}`,
      `/api/files/thumbnail?path=Photos%2Fb-city.jpg&v=1200000-${MODIFIED_MILLISECONDS}`,
      undefined,
      undefined,
    ]);
    expect(screen.queryByRole("grid")).toBeNull();
    expect(storedView()["layout"]).toBe("icons");
  });

  it("opens a tile on one click and selects it by its check box", async () => {
    window.localStorage.setItem(VIEW_KEY, '{"layout":"icons"}');
    const router = renderAt("/files/Photos");
    const grid = await screen.findByRole("listbox", { name: "Files" });

    fireEvent.click(within(grid).getByLabelText("Select b-city.jpg"));
    expect(
      within(grid).getByRole("option", { name: /b-city/ }),
    ).toHaveAttribute("aria-selected", "true");
    expect(addressOf(router)).toBe("/files/Photos");

    fireEvent.click(within(grid).getByRole("option", { name: /^2026/ }));
    expect(addressOf(router)).toBe("/files/Photos/2026");
  });

  it("falls back on the icon when a thumbnail cannot be loaded", async () => {
    window.localStorage.setItem(
      VIEW_KEY,
      '{"layout":"grid","showHidden":false}',
    );
    renderAt("/files/Photos");
    const grid = await screen.findByRole("listbox", { name: "Files" });
    const [picture] = within(grid).getAllByRole("presentation");
    if (picture === undefined) {
      throw new Error("no thumbnail was drawn");
    }

    fireEvent.error(picture);

    expect(
      within(grid).getAllByRole("option")[1]?.querySelector("img"),
    ).toBeNull();
  });
});

describe("Files, one click to open", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("opens a folder on one click, without selecting anything", async () => {
    const router = renderAt("/files");

    fireEvent.click(rowOf(await table(), "Photos"));

    expect(addressOf(router)).toBe("/files/Photos");
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("a-beach.jpg");
    });
    expect(checkedNames(await table())).toEqual([]);
  });

  it("opens a file full screen on one click while the preview pane is hidden", async () => {
    const router = renderAt("/files");

    fireEvent.click(rowOf(await table(), "notes.txt"));

    expect(
      await screen.findByRole("dialog", { name: "Preview of notes.txt" }),
    ).toBeInTheDocument();
    expect(addressOf(router)).toBe("/files?preview=notes.txt");
    expect(checkedNames(await table())).toEqual([]);
  });

  it("selects with the check boxes, one by one, a range with Shift and all at once", async () => {
    const router = renderAt("/files");
    const grid = await table();

    check(grid, "notes.txt");
    check(grid, "song.mp3");
    expect(checkedNames(grid)).toEqual(["notes.txt", "song.mp3"]);
    expect(status()).toHaveTextContent("2 selected · 4 MB");
    expect(addressOf(router)).toBe("/files");

    check(grid, "notes.txt");
    expect(checkedNames(grid)).toEqual(["song.mp3"]);
    check(grid, "report.pdf");
    check(grid, "backup.zip", true);
    expect(checkedNames(grid)).toEqual([
      "backup.zip",
      "clip.mp4",
      "notes.txt",
      "report.pdf",
    ]);

    const all = within(grid).getByLabelText<HTMLInputElement>("Select all");
    expect(all.indeterminate).toBe(true);
    fireEvent.click(all);
    expect(checkedNames(grid)).toHaveLength(7);
    expect(status()).toHaveTextContent("7 selected");
    expect(all).toBeChecked();
    fireEvent.click(all);
    expect(checkedNames(grid)).toEqual([]);
    expect(status()).not.toHaveTextContent("selected");
  });

  it("selects with Ctrl+click and a range with Shift+click, without opening", async () => {
    const router = renderAt("/files");
    const grid = await table();

    fireEvent.click(rowOf(grid, "notes.txt"), { ctrlKey: true });
    fireEvent.click(rowOf(grid, "Photos"), { ctrlKey: true });
    expect(checkedNames(grid)).toEqual(["Photos", "notes.txt"]);

    fireEvent.click(rowOf(grid, "backup.zip"), { shiftKey: true });
    expect(checkedNames(grid)).toEqual(["Photos", "backup.zip"]);

    fireEvent.click(rowOf(grid, "song.mp3"), { metaKey: true });
    expect(checkedNames(grid)).toEqual(["Photos", "backup.zip", "song.mp3"]);
    expect(addressOf(router)).toBe("/files");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("moves the focus with the arrows, checks with Space and extends with Shift", async () => {
    renderAt("/files");
    const grid = await table();
    const first = rowOf(grid, "Documents");
    first.focus();

    fireEvent.keyDown(first, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(rowOf(grid, "Photos")).toHaveFocus();
    expect(checkedNames(grid)).toEqual([]);

    fireEvent.keyDown(grid, { key: " " });
    expect(checkedNames(grid)).toEqual(["Photos"]);
    fireEvent.keyDown(grid, { key: "End" });
    expect(rowOf(grid, "song.mp3")).toHaveFocus();
    expect(checkedNames(grid)).toEqual(["Photos"]);

    fireEvent.keyDown(grid, { key: "ArrowUp", shiftKey: true });
    expect(checkedNames(grid)).toEqual(["report.pdf", "song.mp3"]);
    fireEvent.keyDown(grid, { key: "a", ctrlKey: true });
    expect(checkedNames(grid)).toHaveLength(7);
    fireEvent.keyDown(grid, { key: "Escape" });
    expect(checkedNames(grid)).toEqual([]);
  });

  it("keeps the keyboard working from a check box that was just ticked", async () => {
    renderAt("/files");
    const grid = await table();
    const box = within(grid).getByLabelText("Select notes.txt");
    box.focus();

    fireEvent.click(box);
    await waitFor(() => {
      expect(rowOf(grid, "notes.txt")).toHaveFocus();
    });
    box.focus();
    fireEvent.keyDown(box, { key: "c", ctrlKey: true });
    expect(status()).toHaveTextContent("1 item to copy");

    fireEvent.keyDown(box, { key: " " });
    expect(checkedNames(grid)).toEqual(["notes.txt"]);
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(rowOf(grid, "report.pdf")).toHaveFocus();
  });

  it("opens the focused item with Enter, checked or not", async () => {
    const router = renderAt("/files");
    const grid = await table();
    rowOf(grid, "Documents").focus();

    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "Enter" });

    expect(addressOf(router)).toBe("/files/Photos");
  });

  it("deletes what is checked with Delete, or the focused item when nothing is", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "report.pdf");
    check(grid, "song.mp3");

    fireEvent.keyDown(grid, { key: "Delete" });
    await waitFor(() => {
      expect(bodiesTo("/api/files/trash")).toEqual([
        { paths: ["report.pdf", "song.mp3"] },
      ]);
    });
    await waitFor(async () => {
      expect(listedNames(await table())).not.toContain("song.mp3");
    });

    rowOf(grid, "Documents").focus();
    fireEvent.keyDown(grid, { key: "End" });
    fireEvent.keyDown(grid, { key: "Delete" });
    await waitFor(() => {
      expect(bodiesTo("/api/files/trash").at(-1)).toEqual({
        paths: ["notes.txt"],
      });
    });
  });
});

describe("Files, the toolbar", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  function enabledTools(): string[] {
    return within(toolbar())
      .getAllByRole("button")
      .filter((button) => !(button as HTMLButtonElement).disabled)
      .map((button) => button.getAttribute("aria-label") ?? button.textContent);
  }

  it("holds the actions of the explorer, in their order", async () => {
    renderAt("/files");
    await table();

    expect(
      within(toolbar())
        .getAllByRole("button")
        .map(
          (button) => button.getAttribute("aria-label") ?? button.textContent,
        ),
    ).toEqual([
      "New folder",
      "Upload",
      "Cut",
      "Copy",
      "Paste",
      "Rename",
      "Delete",
      "Sort",
      "View",
      "Preview pane",
      "Show hidden",
      "Lock now",
    ]);
  });

  it("disables what does not apply to the selection", async () => {
    renderAt("/files");
    const grid = await table();
    const always = [
      "New folder",
      "Upload",
      "Sort",
      "View",
      "Preview pane",
      "Show hidden",
      "Lock now",
    ];

    expect(enabledTools()).toEqual(always);

    check(grid, "notes.txt");
    expect(enabledTools()).toEqual([
      "New folder",
      "Upload",
      "Cut",
      "Copy",
      "Rename",
      "Delete",
      ...always.slice(2),
    ]);

    check(grid, "song.mp3");
    expect(enabledTools()).not.toContain("Rename");
    expect(enabledTools()).toContain("Delete");
    expect(tool("Paste")).toBeDisabled();
  });

  it("moves the selection to the trash with Delete", async () => {
    renderAt("/files");
    const grid = await table();

    check(grid, "backup.zip");
    fireEvent.click(tool("Delete"));

    await waitFor(async () => {
      expect(listedNames(await table())).not.toContain("backup.zip");
    });
    expect(api.files.trash.map((item) => item.originalPath)).toEqual([
      "backup.zip",
    ]);
    expect(status()).not.toHaveTextContent("selected");
  });

  it("renames in place, and shows why a name is refused", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    fireEvent.click(tool("Rename"));
    const field = await within(grid).findByRole<HTMLInputElement>("textbox", {
      name: "New name",
    });

    expect(field).toHaveValue("notes.txt");
    expect(field).toHaveFocus();
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 5]);
    expect(screen.queryByRole("form")).toBeNull();

    fireEvent.change(field, { target: { value: "song.mp3" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(await within(grid).findByRole("alert")).toHaveTextContent(
      "“song.mp3” already exists here",
    );

    fireEvent.change(within(grid).getByRole("textbox", { name: "New name" }), {
      target: { value: " todo.txt " },
    });
    fireEvent.keyDown(within(grid).getByRole("textbox", { name: "New name" }), {
      key: "Enter",
    });
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("todo.txt");
    });
    expect(bodiesTo("/api/files/rename").at(-1)).toEqual({
      path: "notes.txt",
      name: "todo.txt",
    });
    expect(screen.queryByRole("textbox", { name: "New name" })).toBeNull();
  });

  it("names the type of each entry from its extension, as Windows does, and sorts by it", async () => {
    renderAt("/files");
    const grid = await table();
    const typeOf = (name: string): string | null =>
      rowOf(grid, name).querySelectorAll("td")[3]?.textContent ?? null;

    expect(
      [
        "Documents",
        "backup.zip",
        "clip.mp4",
        "notes.txt",
        "report.pdf",
        "song.mp3",
      ].map(typeOf),
    ).toEqual([
      "Folder",
      "ZIP archive",
      "MP4 video",
      "Text document",
      "PDF document",
      "MP3 audio",
    ]);

    const type = within(grid).getByRole("columnheader", { name: "Type" });
    fireEvent.click(within(type).getByRole("button", { name: "Type" }));
    expect(listedNames(await table())).toEqual([
      "Documents",
      "Photos",
      "song.mp3",
      "clip.mp4",
      "report.pdf",
      "notes.txt",
      "backup.zip",
    ]);
  });

  it("saves a renamed item on a click elsewhere, as Windows does", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    fireEvent.click(tool("Rename"));
    const field = await within(grid).findByRole("textbox", {
      name: "New name",
    });

    fireEvent.change(field, { target: { value: "todo.txt" } });
    fireEvent.blur(field);

    await waitFor(async () => {
      expect(listedNames(await table())).toContain("todo.txt");
    });
    expect(bodiesTo("/api/files/rename")).toEqual([
      { path: "notes.txt", name: "todo.txt" },
    ]);
    expect(screen.queryByRole("textbox", { name: "New name" })).toBeNull();
  });

  it("gives up on a click elsewhere when the name is unchanged, empty or already refused, the refusal taking the focus back", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    fireEvent.click(tool("Rename"));
    fireEvent.blur(
      await within(grid).findByRole("textbox", { name: "New name" }),
    );
    expect(screen.queryByRole("textbox", { name: "New name" })).toBeNull();

    fireEvent.click(tool("Rename"));
    const field = await within(grid).findByRole("textbox", {
      name: "New name",
    });
    fireEvent.change(field, { target: { value: "song.mp3" } });
    rowOf(grid, "Photos").focus();
    expect(await within(grid).findByRole("alert")).toHaveTextContent(
      "“song.mp3” already exists here",
    );
    expect(bodiesTo("/api/files/rename")).toEqual([
      { path: "notes.txt", name: "song.mp3" },
    ]);
    await waitFor(() => {
      expect(
        within(grid).getByRole("textbox", { name: "New name" }),
      ).toHaveFocus();
    });

    rowOf(grid, "Photos").focus();
    await waitFor(() => {
      expect(screen.queryByRole("textbox", { name: "New name" })).toBeNull();
    });
    expect(bodiesTo("/api/files/rename")).toHaveLength(1);
  });

  it("keeps editing when the window loses the focus, and never saves after Escape", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    fireEvent.click(tool("Rename"));
    const field = await within(grid).findByRole("textbox", {
      name: "New name",
    });
    fireEvent.change(field, { target: { value: "todo.txt" } });
    const windowFocus = vi.spyOn(document, "hasFocus").mockReturnValue(false);
    fireEvent.blur(field);
    windowFocus.mockRestore();

    expect(within(grid).getByRole("textbox", { name: "New name" })).toBe(field);
    fireEvent.keyDown(field, { key: "Escape" });
    fireEvent.blur(field);
    expect(screen.queryByRole("textbox", { name: "New name" })).toBeNull();
    expect(bodiesTo("/api/files/rename")).toEqual([]);
  });

  it("says why a rename saved by leaving for another folder was refused", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    fireEvent.click(tool("Rename"));
    const field = await within(grid).findByRole("textbox", {
      name: "New name",
    });
    fireEvent.change(field, { target: { value: "song.mp3" } });

    fireEvent.blur(field);
    fireEvent.click(rowOf(grid, "Photos"));

    expect(
      await screen.findByText("“song.mp3” already exists here", {
        selector: "p",
      }),
    ).toHaveAttribute("role", "alert");
  });

  it("renames the focused item with F2 and gives up on Escape", async () => {
    renderAt("/files");
    const grid = await table();
    rowOf(grid, "Documents").focus();
    fireEvent.keyDown(grid, { key: "ArrowDown" });

    fireEvent.keyDown(grid, { key: "F2" });
    const field = await within(grid).findByRole("textbox", {
      name: "New name",
    });
    expect(field).toHaveValue("Documents");

    fireEvent.keyDown(field, { key: "Escape" });
    expect(screen.queryByRole("textbox", { name: "New name" })).toBeNull();
    expect(bodiesTo("/api/files/rename")).toEqual([]);
  });

  it("creates a folder from a first row, in the current folder", async () => {
    renderAt("/files/Photos");
    const grid = await table();

    fireEvent.click(tool("New folder"));
    const field = await within(grid).findByRole("textbox", {
      name: "Folder name",
    });
    expect(within(grid).getAllByRole("row")[1]).toContainElement(field);
    expect(bodiesTo("/api/files/folders")).toEqual([]);

    fireEvent.keyDown(field, { key: "Enter" });
    expect(bodiesTo("/api/files/folders")).toEqual([]);
    fireEvent.change(field, { target: { value: "Holidays" } });
    fireEvent.keyDown(field, { key: "Enter" });

    await waitFor(async () => {
      expect(listedNames(await table())).toContain("Holidays");
    });
    expect(bodiesTo("/api/files/folders")).toEqual([
      { path: "Photos", name: "Holidays" },
    ]);
    expect(screen.queryByRole("textbox", { name: "Folder name" })).toBeNull();
  });

  it("creates the first folder of an empty folder, and gives up on Escape", async () => {
    renderAt("/files/Documents");
    await screen.findByText(
      "This folder is empty. Drop files here or use Upload.",
    );

    fireEvent.click(tool("New folder"));
    const field = await screen.findByRole("textbox", { name: "Folder name" });
    fireEvent.keyDown(field, { key: "Escape" });

    expect(screen.queryByRole("textbox", { name: "Folder name" })).toBeNull();
    expect(
      screen.getByText("This folder is empty. Drop files here or use Upload."),
    ).toBeInTheDocument();
    expect(bodiesTo("/api/files/folders")).toEqual([]);
  });
});

describe("Files, cut, copy and paste", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("moves what was cut into the folder where it is pasted", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    check(grid, "song.mp3");

    fireEvent.click(tool("Cut"));
    expect(status()).toHaveTextContent("2 items to move");
    expect(rowOf(grid, "notes.txt")).toHaveAttribute("data-cut", "true");
    expect(rowOf(grid, "report.pdf")).toHaveAttribute("data-cut", "false");
    expect(tool("Paste")).toBeDisabled();

    fireEvent.click(rowOf(grid, "Photos"));
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("a-beach.jpg");
    });
    expect(status()).toHaveTextContent("2 items to move");
    fireEvent.click(tool("Paste"));

    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["notes.txt", "song.mp3"], destination: "Photos" },
      ]);
    });
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("notes.txt");
    });
    expect(status()).not.toHaveTextContent("to move");
    expect(tool("Paste")).toBeDisabled();
  });

  it("copies what was copied, as many times as it is pasted", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");

    fireEvent.click(tool("Copy"));
    expect(status()).toHaveTextContent("1 item to copy");
    expect(rowOf(grid, "notes.txt")).toHaveAttribute("data-cut", "false");
    fireEvent.click(tool("Paste"));
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("notes (2).txt");
    });
    fireEvent.click(tool("Paste"));
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("notes (3).txt");
    });

    expect(bodiesTo("/api/files/copy")).toEqual([
      { paths: ["notes.txt"], destination: "" },
      { paths: ["notes.txt"], destination: "" },
    ]);
    expect(status()).toHaveTextContent("1 item to copy");
  });

  it("cuts, copies and pastes with the keyboard, and empties the clipboard with Escape", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");

    fireEvent.keyDown(grid, { key: "x", ctrlKey: true });
    expect(status()).toHaveTextContent("1 item to move");
    fireEvent.keyDown(grid, { key: "c", ctrlKey: true });
    expect(status()).toHaveTextContent("1 item to copy");

    fireEvent.keyDown(grid, { key: "Escape" });
    expect(checkedNames(grid)).toEqual([]);
    expect(status()).toHaveTextContent("1 item to copy");
    fireEvent.keyDown(grid, { key: "Escape" });
    expect(status()).not.toHaveTextContent("to copy");

    check(grid, "song.mp3");
    fireEvent.keyDown(grid, { key: "c", ctrlKey: true });
    fireEvent.keyDown(grid, { key: "v", ctrlKey: true });
    await waitFor(() => {
      expect(bodiesTo("/api/files/copy")).toEqual([
        { paths: ["song.mp3"], destination: "" },
      ]);
    });
  });

  it("pastes into a folder from its menu, and never a folder into itself", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "Photos");
    check(grid, "notes.txt");
    fireEvent.click(tool("Cut"));

    fireEvent.contextMenu(rowOf(grid, "Photos"));
    expect(menuLabels()).not.toContain("PasteCtrl+V");
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    fireEvent.contextMenu(rowOf(grid, "Documents"));
    chooseInMenu(/Paste/);

    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["Photos", "notes.txt"], destination: "Documents" },
      ]);
    });
    expect(api.files.has("Documents/Photos/a-beach.jpg")).toBe(true);
  });

  it("pastes with Ctrl+V into the folder focused in the tree", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    fireEvent.keyDown(grid, { key: "c", ctrlKey: true });
    const folders = screen.getByRole("tree", { name: "Folder tree" });
    const documents = await within(folders).findByRole("treeitem", {
      name: /Documents/,
    });
    documents.focus();

    fireEvent.keyDown(documents, { key: "v", ctrlKey: true });

    await waitFor(() => {
      expect(bodiesTo("/api/files/copy")).toEqual([
        { paths: ["notes.txt"], destination: "Documents" },
      ]);
    });
    expect(status()).toHaveTextContent("1 item to copy");
  });

  it("never pastes a folder into itself from the tree", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "Photos");
    fireEvent.keyDown(grid, { key: "x", ctrlKey: true });
    const folders = screen.getByRole("tree", { name: "Folder tree" });
    const photos = await within(folders).findByRole("treeitem", {
      name: /Photos/,
    });

    fireEvent.keyDown(photos, { key: "v", ctrlKey: true });

    expect(bodiesTo("/api/files/move")).toEqual([]);
    expect(status()).toHaveTextContent("1 item to move");
  });

  it("says why a paste was refused and keeps the clipboard", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    fireEvent.click(tool("Cut"));
    fireEvent.click(rowOf(grid, "Photos"));
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("a-beach.jpg");
    });
    api.files.unreachable = true;

    fireEvent.click(tool("Paste"));

    expect(
      await screen.findByText("The drive can't be reached", { selector: "p" }),
    ).toHaveAttribute("role", "alert");
    expect(status()).toHaveTextContent("1 item to move");
  });
});

describe("Files, the context menu", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("opens on a right click with the actions that apply to a file", async () => {
    const clicked = downloads();
    renderAt("/files");
    const grid = await table();

    fireEvent.contextMenu(rowOf(grid, "report.pdf"), {
      clientX: 300,
      clientY: 200,
    });
    const menu = screen.getByRole("menu", { name: "Actions for report.pdf" });

    expect(menu).toHaveStyle({ left: "300px", top: "200px" });
    expect(menuLabels()).toEqual([
      "Open",
      "Download",
      "CutCtrl+X",
      "CopyCtrl+C",
      "RenameF2",
      "DeleteDel",
    ]);
    chooseInMenu("Download");
    expect(clicked).toEqual([
      "/api/files/content?path=report.pdf&download=true",
    ]);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("pins a folder to Quick access, then offers to unpin it", async () => {
    renderAt("/files");
    const grid = await table();

    fireEvent.contextMenu(rowOf(grid, "Photos"));
    expect(menuLabels()).toEqual([
      "Open",
      "CutCtrl+X",
      "CopyCtrl+C",
      "PasteCtrl+V",
      "RenameF2",
      "DeleteDel",
      "Pin to Quick access",
    ]);
    chooseInMenu("Pin to Quick access");

    const pins = await screen.findByRole("list", { name: "Quick access" });
    expect(
      within(pins).getByRole("button", { name: "Photos" }),
    ).toBeInTheDocument();
    expect(bodiesTo("/api/files/quick-access")).toEqual([{ path: "Photos" }]);

    fireEvent.contextMenu(rowOf(grid, "Photos"));
    chooseInMenu("Unpin from Quick access");
    await waitFor(() => {
      expect(screen.queryByRole("list", { name: "Quick access" })).toBeNull();
    });
    expect(api.requestsTo("DELETE", "/api/files/quick-access/1")).toHaveLength(
      1,
    );
  });

  it("acts on the whole selection when it opens on a checked item, otherwise on the item alone", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    check(grid, "song.mp3");

    fireEvent.contextMenu(rowOf(grid, "song.mp3"));
    expect(
      screen.getByRole("menu", { name: "Actions for 2 selected" }),
    ).toBeInTheDocument();
    expect(menuLabels()).toEqual(["CutCtrl+X", "CopyCtrl+C", "DeleteDel"]);
    chooseInMenu(/Cut/);
    expect(status()).toHaveTextContent("2 items to move");

    fireEvent.contextMenu(rowOf(grid, "backup.zip"));
    chooseInMenu(/Delete/);
    await waitFor(() => {
      expect(bodiesTo("/api/files/trash")).toEqual([{ paths: ["backup.zip"] }]);
    });
  });

  it("opens with the menu key on the focused item, and renames from it", async () => {
    renderAt("/files");
    const grid = await table();
    rowOf(grid, "Documents").focus();
    fireEvent.keyDown(grid, { key: "End" });

    fireEvent.keyDown(grid, { key: "ContextMenu" });
    expect(
      screen.getByRole("menu", { name: "Actions for song.mp3" }),
    ).toBeInTheDocument();
    chooseInMenu(/Rename/);

    expect(
      await within(grid).findByRole("textbox", { name: "New name" }),
    ).toHaveValue("song.mp3");
  });

  it("offers the empty part of the folder what creates, pastes, sorts and shows", async () => {
    renderAt("/files");
    const grid = await table();

    fireEvent.contextMenu(mainView(), { clientX: 500, clientY: 400 });
    expect(
      screen.getByRole("menu", { name: "Actions for this folder" }),
    ).toBeInTheDocument();
    expect(menuLabels()).toEqual([
      "New folder",
      "Upload",
      "PasteCtrl+V",
      "Name",
      "Date modified",
      "Type",
      "Size",
      "Ascending",
      "Descending",
      "Details",
      "Large icons",
    ]);
    chooseInMenu("Size");
    expect(
      within(grid).getByRole("columnheader", { name: "Size" }),
    ).toHaveAttribute("aria-sort", "ascending");

    fireEvent.contextMenu(mainView());
    chooseInMenu("New folder");
    expect(
      await screen.findByRole("textbox", { name: "Folder name" }),
    ).toBeInTheDocument();
  });
});

describe("Files, dragging", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("moves dragged items onto a folder, the whole selection at once", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    check(grid, "song.mp3");
    const dataTransfer = transferOf();

    fireEvent.dragStart(rowOf(grid, "song.mp3"), { dataTransfer });
    fireEvent.dragOver(rowOf(grid, "Photos"), { dataTransfer });
    expect(rowOf(grid, "Photos")).toHaveAttribute("data-drop-target", "true");
    fireEvent.drop(rowOf(grid, "Photos"), { dataTransfer });

    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["notes.txt", "song.mp3"], destination: "Photos" },
      ]);
    });
    expect(api.requestsTo("PUT", "/api/files/content")).toEqual([]);
  });

  it("moves an item that is not checked alone, and does not take a file for a target", async () => {
    renderAt("/files");
    const grid = await table();
    check(grid, "notes.txt");
    const dataTransfer = transferOf();

    fireEvent.dragStart(rowOf(grid, "song.mp3"), { dataTransfer });
    fireEvent.dragOver(rowOf(grid, "notes.txt"), { dataTransfer });
    fireEvent.drop(rowOf(grid, "notes.txt"), { dataTransfer });
    expect(rowOf(grid, "notes.txt")).toHaveAttribute(
      "data-drop-target",
      "false",
    );
    expect(bodiesTo("/api/files/move")).toEqual([]);

    fireEvent.drop(rowOf(grid, "Documents"), { dataTransfer });
    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["song.mp3"], destination: "Documents" },
      ]);
    });
  });

  it("moves dragged items onto a folder of the tree", async () => {
    renderAt("/files/Photos");
    const grid = await table();
    const tree = await screen.findByRole("tree", { name: "Folder tree" });
    const documents = await within(tree).findByRole("treeitem", {
      name: /Documents/,
    });
    const dataTransfer = transferOf();

    fireEvent.dragStart(rowOf(grid, "readme.txt"), { dataTransfer });
    fireEvent.dragOver(documents, { dataTransfer });
    expect(documents).toHaveAttribute("data-drop-target", "true");
    fireEvent.drop(documents, { dataTransfer });

    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["Photos/readme.txt"], destination: "Documents" },
      ]);
    });
  });

  it("moves dragged items onto a pinned folder, and leaves them when they are already there", async () => {
    api.files.pin("Documents", "Photos");
    renderAt("/files/Photos");
    const grid = await table();
    const pins = await screen.findByRole("list", { name: "Quick access" });
    const dataTransfer = transferOf();

    fireEvent.dragStart(rowOf(grid, "readme.txt"), { dataTransfer });
    fireEvent.drop(within(pins).getByRole("button", { name: "Photos" }), {
      dataTransfer,
    });
    expect(bodiesTo("/api/files/move")).toEqual([]);

    fireEvent.dragOver(
      within(pins).getByRole("button", { name: "Documents" }),
      {
        dataTransfer,
      },
    );
    fireEvent.drop(within(pins).getByRole("button", { name: "Documents" }), {
      dataTransfer,
    });
    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["Photos/readme.txt"], destination: "Documents" },
      ]);
    });
  });
});

describe("Files, the navigation pane", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  async function tree(): Promise<HTMLElement> {
    return screen.findByRole("tree", { name: "Folder tree" });
  }

  function treeLabels(folders: HTMLElement): string[] {
    return within(folders)
      .getAllByRole("treeitem")
      .map(
        (item) =>
          `${"  ".repeat(Number(item.getAttribute("aria-level")) - 1)}${item.textContent}`,
      );
  }

  it("shows the folders of the drive, loaded by name only", async () => {
    renderAt("/files");
    const folders = await tree();

    await within(folders).findByRole("treeitem", { name: /Photos/ });
    expect(treeLabels(folders)).toEqual(["Files", "  Documents", "  Photos"]);
    expect(queriesTo("/api/files/folders")).toEqual(["path="]);
    expect(
      within(folders).getByRole("treeitem", { name: /^Files/ }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("opens a folder of the tree on a click and marks it", async () => {
    const router = renderAt("/files");
    const folders = await tree();

    fireEvent.click(
      await within(folders).findByRole("treeitem", { name: /Photos/ }),
    );

    expect(addressOf(router)).toBe("/files/Photos");
    expect(
      within(folders).getByRole("treeitem", { name: /Photos/ }),
    ).toHaveAttribute("aria-current", "page");
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("a-beach.jpg");
    });
  });

  it("loads the folders of a folder when it is expanded, and drops the arrow of one that holds none", async () => {
    renderAt("/files");
    const folders = await tree();

    fireEvent.click(
      await within(folders).findByRole("button", { name: "Expand Photos" }),
    );
    await within(folders).findByRole("treeitem", { name: /2026/ });
    expect(treeLabels(folders)).toEqual([
      "Files",
      "  Documents",
      "  Photos",
      "    2026",
    ]);
    expect(queriesTo("/api/files/folders")).toEqual(["path=", "path=Photos"]);

    fireEvent.click(
      within(folders).getByRole("button", { name: "Expand Documents" }),
    );
    await waitFor(() => {
      expect(
        within(folders).queryByRole("button", { name: /Documents$/ }),
      ).toBeNull();
    });

    fireEvent.click(
      within(folders).getByRole("button", { name: "Collapse Photos" }),
    );
    expect(treeLabels(folders)).toEqual(["Files", "  Documents", "  Photos"]);
  });

  it("opens the tree down to the current folder", async () => {
    renderAt("/files/Photos/2026");
    const folders = await tree();

    const current = await within(folders).findByRole("treeitem", {
      name: /2026/,
    });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current).toHaveAttribute("aria-level", "3");
  });

  it("opens the trash from the bottom of the pane", async () => {
    const router = renderAt("/files/Photos");
    await table();
    const pane = navigationPane();

    fireEvent.click(within(pane).getByRole("button", { name: "Trash" }));

    expect(addressOf(router)).toBe("/files?view=trash");
    expect(await screen.findByText("The trash is empty")).toBeInTheDocument();
    expect(within(pane).getByRole("button", { name: "Trash" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("offers a folder of the tree the clipboard, the trash and the pin", async () => {
    renderAt("/files");
    const folders = await tree();
    const photos = await within(folders).findByRole("treeitem", {
      name: /Photos/,
    });

    fireEvent.contextMenu(photos);
    expect(menuLabels()).toEqual([
      "Open",
      "Cut",
      "Copy",
      "Paste",
      "Delete",
      "Pin to Quick access",
    ]);
    chooseInMenu("Cut");
    expect(status()).toHaveTextContent("1 item to move");

    fireEvent.contextMenu(
      within(folders).getByRole("treeitem", { name: /Documents/ }),
    );
    chooseInMenu("Paste");
    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["Photos"], destination: "Documents" },
      ]);
    });

    fireEvent.contextMenu(
      within(folders).getByRole("treeitem", { name: /^Files/ }),
    );
    expect(menuLabels()).toEqual(["Open", "Paste"]);
  });

  it("says how to pin while Quick access is empty", async () => {
    renderAt("/files");
    await table();

    expect(
      screen.getByText("Right-click a folder to pin it here"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Quick access" })).toBeNull();
  });

  it("lists the pinned folders, opens one on a click and keeps them after a reload", async () => {
    api.files.pin("Photos/2026", "Documents");
    const router = renderAt("/files");
    const pins = await screen.findByRole("list", { name: "Quick access" });

    expect(
      within(pins)
        .getAllByRole("button")
        .map((button) => [button.textContent, button.getAttribute("title")]),
    ).toEqual([
      ["2026", "Files / Photos / 2026"],
      ["Documents", "Files / Documents"],
    ]);
    fireEvent.click(within(pins).getByRole("button", { name: "2026" }));
    expect(addressOf(router)).toBe("/files/Photos/2026");
    expect(within(pins).getByRole("button", { name: "2026" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    renderAt("/files");
    expect(
      await within(
        screen.getAllByRole("list", { name: "Quick access" })[1] ?? pins,
      ).findByRole("button", { name: "Documents" }),
    ).toBeInTheDocument();
  });

  it("reorders the pins from their menu and by dragging one onto another", async () => {
    api.files.pin("Photos", "Documents", "Photos/2026");
    renderAt("/files");
    const pins = await screen.findByRole("list", { name: "Quick access" });
    const order = (): (string | null)[] =>
      within(pins)
        .getAllByRole("button")
        .map((button) => button.textContent);

    fireEvent.contextMenu(within(pins).getByRole("button", { name: "2026" }));
    expect(
      screen.getByRole("menu", {
        name: "Actions for the pinned folder 2026",
      }),
    ).toBeInTheDocument();
    expect(menuLabels()).toEqual([
      "Open",
      "Paste",
      "Move up",
      "Move down",
      "Unpin from Quick access",
    ]);
    chooseInMenu("Move up");
    await waitFor(() => {
      expect(order()).toEqual(["Photos", "2026", "Documents"]);
    });

    const dataTransfer = transferOf();
    fireEvent.dragStart(
      within(pins).getByRole("button", { name: "Documents" }),
      {
        dataTransfer,
      },
    );
    fireEvent.drop(within(pins).getByRole("button", { name: "Photos" }), {
      dataTransfer,
    });
    await waitFor(() => {
      expect(order()).toEqual(["Documents", "Photos", "2026"]);
    });
    expect(bodiesTo("/api/files/quick-access/order", "PUT")).toEqual([
      { pinIds: [1, 3, 2] },
      { pinIds: [2, 1, 3] },
    ]);
    expect(bodiesTo("/api/files/move")).toEqual([]);
  });

  it("unpins from the menu of a pin, with the menu key too", async () => {
    api.files.pin("Photos", "Documents");
    renderAt("/files");
    const pins = await screen.findByRole("list", { name: "Quick access" });

    fireEvent.keyDown(within(pins).getByRole("button", { name: "Photos" }), {
      key: "ContextMenu",
    });
    chooseInMenu("Unpin from Quick access");

    await waitFor(() => {
      expect(within(pins).getAllByRole("button")).toHaveLength(1);
    });
    expect(api.files.pins.map((pin) => pin.path)).toEqual(["Documents"]);
  });

  it("follows a pinned folder that is renamed", async () => {
    api.files.pin("Photos");
    renderAt("/files");
    const grid = await table();

    fireEvent.contextMenu(rowOf(grid, "Photos"));
    chooseInMenu(/Rename/);
    const field = await within(grid).findByRole("textbox", {
      name: "New name",
    });
    fireEvent.change(field, { target: { value: "Pictures" } });
    fireEvent.keyDown(field, { key: "Enter" });

    const pins = screen.getByRole("list", { name: "Quick access" });
    expect(
      await within(pins).findByRole("button", { name: "Pictures" }),
    ).toHaveAttribute("title", "Files / Pictures");
  });

  it("says that a pinned folder is gone when it is opened, and unpins it", async () => {
    api.files.pin("Gone");
    renderAt("/files");
    const pins = await screen.findByRole("list", { name: "Quick access" });

    fireEvent.click(within(pins).getByRole("button", { name: "Gone" }));
    expect(
      await screen.findByRole("heading", { name: "This folder doesn't exist" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Unpin" }));

    await waitFor(() => {
      expect(screen.queryByRole("list", { name: "Quick access" })).toBeNull();
    });
    expect(api.files.pins).toEqual([]);
  });

  it("is resized with its handle and hidden from the View menu, both remembered", async () => {
    renderAt("/files");
    await table();
    const handle = screen.getByRole("separator", {
      name: "Resize the navigation pane",
    });

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", "264");
    expect(storedView()["navigation"]).toEqual({ shown: true, width: 264 });

    fireEvent.click(tool("View"));
    chooseInMenu("Navigation pane");
    expect(
      screen.queryByRole("navigation", { name: "Navigation pane" }),
    ).toBeNull();
    expect(screen.queryByRole("tree")).toBeNull();
    expect(storedView()["navigation"]).toEqual({ shown: false, width: 264 });

    fireEvent.click(tool("View"));
    chooseInMenu("Navigation pane");
    expect(await tree()).toBeInTheDocument();
  });
});

describe("Files, the address bar", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  function bar(name: string): HTMLElement {
    return screen.getByRole("button", { name });
  }

  it("shows the trail, each folder above the current one a link", async () => {
    const router = renderAt("/files/Photos/2026");
    await table();
    const trail = screen.getByRole("navigation", { name: "Folders" });

    expect(
      within(trail)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Files", "/files"],
      ["Photos", "/files/Photos"],
    ]);
    fireEvent.click(screen.getByRole("link", { name: "Photos" }));
    expect(addressOf(router)).toBe("/files/Photos");
  });

  it("goes back, forward and up, each disabled when there is nowhere to go", async () => {
    const router = renderAt("/files");
    const grid = await table();

    expect(bar("Back")).toBeDisabled();
    expect(bar("Forward")).toBeDisabled();
    expect(bar("Up")).toBeDisabled();

    fireEvent.click(rowOf(grid, "Photos"));
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("2026");
    });
    fireEvent.click(rowOf(await table(), "2026"));
    expect(addressOf(router)).toBe("/files/Photos/2026");

    fireEvent.click(bar("Back"));
    expect(addressOf(router)).toBe("/files/Photos");
    expect(bar("Forward")).toBeEnabled();
    fireEvent.click(bar("Back"));
    expect(addressOf(router)).toBe("/files");
    expect(bar("Back")).toBeDisabled();

    fireEvent.click(bar("Forward"));
    fireEvent.click(bar("Forward"));
    expect(addressOf(router)).toBe("/files/Photos/2026");
    expect(bar("Forward")).toBeDisabled();

    fireEvent.click(bar("Up"));
    expect(addressOf(router)).toBe("/files/Photos");
    expect(bar("Forward")).toBeDisabled();
    fireEvent.click(bar("Back"));
    expect(addressOf(router)).toBe("/files/Photos/2026");
  });

  it("follows the Back button of the browser too", async () => {
    const router = renderAt("/files");
    fireEvent.click(rowOf(await table(), "Photos"));
    expect(addressOf(router)).toBe("/files/Photos");

    await act(async () => {
      await router.navigate(-1);
    });

    expect(addressOf(router)).toBe("/files");
    expect(bar("Back")).toBeDisabled();
    expect(bar("Forward")).toBeEnabled();
  });

  it("turns into an editable path on a click on its empty part, and goes on Enter", async () => {
    const router = renderAt("/files/Photos");
    await table();

    fireEvent.click(bar("Edit the path"));
    const field = screen.getByRole("textbox", { name: "Path" });
    expect(field).toHaveValue("Photos");
    expect(field).toHaveFocus();

    fireEvent.change(field, { target: { value: "Photos\\2026\\" } });
    fireEvent.keyDown(field, { key: "Enter" });

    await waitFor(() => {
      expect(addressOf(router)).toBe("/files/Photos/2026");
    });
    expect(screen.queryByRole("textbox", { name: "Path" })).toBeNull();
    await waitFor(async () => {
      expect(listedNames(await table())).toEqual(["beach-party.jpg"]);
    });
  });

  it("explains a path that is not a folder of the drive, and gives up on Escape", async () => {
    const router = renderAt("/files/Photos");
    await table();
    fireEvent.click(bar("Edit the path"));
    const field = screen.getByRole("textbox", { name: "Path" });

    fireEvent.change(field, { target: { value: "Photos/2030" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No folder at “Photos/2030”",
    );
    expect(field).toBeInvalid();
    expect(addressOf(router)).toBe("/files/Photos");

    fireEvent.keyDown(field, { key: "Escape" });
    expect(screen.queryByRole("textbox", { name: "Path" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      within(screen.getByRole("navigation", { name: "Folders" })).getByText(
        "Photos",
      ),
    ).toHaveAttribute("aria-current", "page");
  });

  it("shows a typed file in its folder, selected", async () => {
    const router = renderAt("/files");
    await table();
    fireEvent.click(bar("Edit the path"));
    const field = screen.getByRole("textbox", { name: "Path" });

    fireEvent.change(field, { target: { value: "Photos/readme.txt" } });
    fireEvent.keyDown(field, { key: "Enter" });

    await waitFor(() => {
      expect(addressOf(router)).toBe("/files/Photos");
    });
    await waitFor(async () => {
      expect(checkedNames(await table())).toEqual(["readme.txt"]);
    });
    expect(rowOf(await table(), "readme.txt")).toHaveFocus();
  });
});

describe("Files, the preview pane", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("is toggled from the toolbar and remembered in this browser", async () => {
    renderAt("/files");
    await table();
    expect(screen.queryByRole("complementary", { name: "Preview" })).toBeNull();

    fireEvent.click(tool("Preview pane"));

    const pane = screen.getByRole("complementary", { name: "Preview" });
    expect(pane).toHaveTextContent("Select a file to preview");
    expect(tool("Preview pane")).toHaveAttribute("aria-pressed", "true");
    expect(storedView()["preview"]).toEqual({ shown: true, width: 360 });

    fireEvent.keyDown(
      screen.getByRole("separator", { name: "Resize the preview pane" }),
      { key: "ArrowLeft" },
    );
    expect(storedView()["preview"]).toEqual({ shown: true, width: 376 });

    fireEvent.click(tool("Preview pane"));
    expect(screen.queryByRole("complementary", { name: "Preview" })).toBeNull();
  });

  it("shows the file that is clicked, without the full-screen viewer", async () => {
    window.localStorage.setItem(VIEW_KEY, '{"preview":{"shown":true}}');
    const router = renderAt("/files/Photos");
    const grid = await table();
    const pane = screen.getByRole("complementary", { name: "Preview" });

    fireEvent.click(rowOf(grid, "a-beach.jpg"));

    expect(
      await within(pane).findByRole("heading", { name: "a-beach.jpg" }),
    ).toBeInTheDocument();
    expect(within(pane).getByRole("img")).toHaveAttribute(
      "src",
      "/api/files/content?path=Photos%2Fa-beach.jpg",
    );
    expect(within(pane).getByText(/^Image · 2\.3 MB · /)).toBeInTheDocument();
    expect(addressOf(router)).toBe("/files/Photos?preview=a-beach.jpg");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(rowOf(grid, "a-beach.jpg")).toHaveAttribute("data-opened", "true");
    expect(checkedNames(grid)).toEqual([]);

    fireEvent.click(rowOf(grid, "readme.txt"));
    expect(
      await within(pane).findByRole("heading", { name: "readme.txt" }),
    ).toBeInTheDocument();
  });

  it("opens the full-screen viewer and downloads from the pane", async () => {
    const clicked = downloads();
    window.localStorage.setItem(VIEW_KEY, '{"preview":{"shown":true}}');
    renderAt("/files/Photos?preview=a-beach.jpg");
    const pane = await screen.findByRole("complementary", { name: "Preview" });
    await within(pane).findByRole("heading", { name: "a-beach.jpg" });

    fireEvent.click(within(pane).getByRole("button", { name: "Download" }));
    expect(clicked).toEqual([
      "/api/files/content?path=Photos%2Fa-beach.jpg&download=true",
    ]);

    fireEvent.click(within(pane).getByRole("button", { name: "Open" }));
    const viewer = screen.getByRole("dialog", {
      name: "Preview of a-beach.jpg",
    });
    fireEvent.click(within(viewer).getByRole("button", { name: "Next image" }));
    expect(
      screen.getByRole("dialog", { name: "Preview of b-city.jpg" }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      within(pane).getByRole("heading", { name: "b-city.jpg" }),
    ).toBeInTheDocument();
  });

  it("shows the one file that is checked when none is opened", async () => {
    window.localStorage.setItem(VIEW_KEY, '{"preview":{"shown":true}}');
    renderAt("/files");
    const grid = await table();
    const pane = screen.getByRole("complementary", { name: "Preview" });

    check(grid, "notes.txt");
    expect(
      await within(pane).findByText(/Buy milk\s+Call the plumber/),
    ).toBeInTheDocument();

    check(grid, "song.mp3");
    expect(pane).toHaveTextContent("Select a file to preview");
    check(grid, "notes.txt");
    check(grid, "song.mp3");
    check(grid, "Photos");
    expect(pane).toHaveTextContent("Select a file to preview");
  });
});

describe("Files, the status bar", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("counts the items and gives the free space of the drive", async () => {
    renderAt("/files");
    await table();

    expect(status()).toHaveTextContent("7 items");
    expect(status()).toHaveTextContent("407 GB free of 468 GB");
  });

  it("gives no size once a folder is checked, and no free space when the drive has none to give", async () => {
    api.files.space = null;
    renderAt("/files");
    const grid = await table();

    check(grid, "notes.txt");
    expect(status()).toHaveTextContent("1 selected · 2 KB");
    check(grid, "Photos");
    expect(status()).toHaveTextContent("2 selected");
    expect(status()).not.toHaveTextContent("·");
    expect(status()).not.toHaveTextContent("free");
  });
});

describe("Files, uploads", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("uploads the chosen files into the current folder, one request each", async () => {
    renderAt("/files/Photos");
    await table();
    const picker = screen.getByLabelText<HTMLInputElement>("Files to upload");
    const opened = vi.spyOn(picker, "click");

    fireEvent.click(tool("Upload"));
    expect(opened).toHaveBeenCalledTimes(1);
    fireEvent.change(picker, {
      target: { files: [fileOf("new.jpg"), fileOf("b-city.jpg", "12345")] },
    });

    const uploads = await screen.findByRole("region", { name: "Uploads" });
    expect(
      await within(uploads).findByRole("heading", { name: "2 files uploaded" }),
    ).toBeInTheDocument();
    expect(api.files.uploaded).toEqual([
      { folder: "Photos", name: "new.jpg", size: 10 },
      { folder: "Photos", name: "b-city (2).jpg", size: 5 },
    ]);
    expect(
      api
        .requestsTo("PUT", "/api/files/content")
        .map((request) => request.query),
    ).toEqual(["path=Photos&name=new.jpg", "path=Photos&name=b-city.jpg"]);
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("b-city (2).jpg");
    });

    fireEvent.click(
      within(uploads).getByRole("button", { name: "Close uploads" }),
    );
    expect(screen.queryByRole("region", { name: "Uploads" })).toBeNull();
  });

  it("shows the progress of the file being sent and the ones waiting", async () => {
    api.uploads.hold = true;
    renderAt("/files");
    await table();

    fireEvent.change(screen.getByLabelText("Files to upload"), {
      target: { files: [fileOf("first.bin"), fileOf("second.bin")] },
    });
    const uploads = await screen.findByRole("region", { name: "Uploads" });
    await waitFor(() => {
      expect(api.uploads.held).toHaveLength(1);
    });
    act(() => {
      api.uploads.held[0]?.progress(4);
    });

    expect(
      within(uploads).getByRole("heading", { name: "Uploading 1 of 2" }),
    ).toBeInTheDocument();
    expect(
      within(uploads).getByRole("progressbar", { name: "Upload of first.bin" }),
    ).toHaveAttribute("aria-valuenow", "40");
    expect(within(uploads).getByText("4 B of 10 B")).toBeInTheDocument();
    expect(within(uploads).getByText("Waiting · 10 B")).toBeInTheDocument();
    expect(
      within(uploads).queryByRole("button", { name: "Close uploads" }),
    ).toBeNull();

    await act(async () => {
      await api.uploads.held[0]?.finish();
    });
    await waitFor(() => {
      expect(api.uploads.held).toHaveLength(2);
    });
    expect(
      within(uploads).getByRole("heading", { name: "Uploading 2 of 2" }),
    ).toBeInTheDocument();
  });

  it("cancels a waiting upload and the one being sent", async () => {
    api.uploads.hold = true;
    renderAt("/files");
    await table();
    fireEvent.change(screen.getByLabelText("Files to upload"), {
      target: { files: [fileOf("first.bin"), fileOf("second.bin")] },
    });
    const uploads = await screen.findByRole("region", { name: "Uploads" });
    await waitFor(() => {
      expect(api.uploads.held).toHaveLength(1);
    });

    fireEvent.click(
      within(uploads).getByRole("button", { name: "Cancel second.bin" }),
    );
    fireEvent.click(
      within(uploads).getByRole("button", { name: "Cancel first.bin" }),
    );

    await waitFor(() => {
      expect(within(uploads).getAllByText("Canceled")).toHaveLength(2);
    });
    expect(api.uploads.held).toHaveLength(1);
    expect(api.files.uploaded).toEqual([]);
  });

  it("says why an upload failed and goes on with the next", async () => {
    api.files.uploadRefusal = "too_large";
    renderAt("/files");
    await table();

    fireEvent.change(screen.getByLabelText("Files to upload"), {
      target: { files: [fileOf("huge.bin")] },
    });

    const uploads = await screen.findByRole("region", { name: "Uploads" });
    expect(
      await within(uploads).findByText(
        "Too large: the limit is 10 GB per file",
      ),
    ).toBeInTheDocument();
    expect(
      within(uploads).getByRole("heading", { name: "0 uploaded, 1 failed" }),
    ).toBeInTheDocument();
  });

  it("holds back a file above the limit without sending it", async () => {
    renderAt("/files");
    await table();
    const huge = fileOf("huge.iso");
    Object.defineProperty(huge, "size", { value: 10 * 1024 ** 3 + 1 });

    fireEvent.change(screen.getByLabelText("Files to upload"), {
      target: { files: [huge, fileOf("small.txt")] },
    });

    const uploads = await screen.findByRole("region", { name: "Uploads" });
    expect(
      await within(uploads).findByRole("heading", {
        name: "1 uploaded, 1 failed",
      }),
    ).toBeInTheDocument();
    expect(
      within(uploads).getByText("Too large: the limit is 10 GB per file"),
    ).toBeInTheDocument();
    expect(
      api
        .requestsTo("PUT", "/api/files/content")
        .map((request) => request.query),
    ).toEqual(["path=&name=small.txt"]);
  });

  it("uploads files dropped from the desktop and leaves folders out", async () => {
    renderAt("/files/Photos");
    await table();
    const browser = screen.getByRole("region", { name: "Files" });
    const photo = fileOf("dropped.jpg");
    const dataTransfer = transferOf([photo, fileOf("Holidays")]);
    dataTransfer.items = [
      { kind: "file", getAsFile: () => photo },
      Object.assign(
        { kind: "file", getAsFile: () => fileOf("Holidays") },
        { webkitGetAsEntry: () => ({ isDirectory: true }) },
      ),
    ];

    fireEvent.dragOver(browser, { dataTransfer });
    expect(screen.getByText("Drop to upload here")).toBeInTheDocument();
    fireEvent.drop(browser, { dataTransfer });

    expect(screen.queryByText("Drop to upload here")).toBeNull();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Folders can't be dropped: open the folder and drop its files.",
    );
    await waitFor(() => {
      expect(api.files.uploaded).toEqual([
        { folder: "Photos", name: "dropped.jpg", size: 10 },
      ]);
    });
  });
});

describe("Files, the search", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  function searchBox(): HTMLElement {
    return screen.getByRole("searchbox", { name: "Search files" });
  }

  it("searches the whole drive by default, whatever the current folder", async () => {
    const router = renderAt("/files/Documents");
    await screen.findByText(
      "This folder is empty. Drop files here or use Upload.",
    );
    expect(searchBox()).toHaveAttribute(
      "placeholder",
      "Search the whole drive…",
    );
    expect(screen.queryByRole("radiogroup", { name: "Search in" })).toBeNull();

    fireEvent.change(searchBox(), { target: { value: "beach" } });

    const results = await table("Search results");
    expect(addressOf(router)).toBe("/files/Documents?q=beach");
    expect(queriesTo("/api/files/search")).toEqual(["path=&q=beach"]);
    expect(
      within(results)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["", "Name", "Date modified", "Type", "Size", "Folder"]);
    expect(
      within(results)
        .getAllByRole("row")
        .slice(1)
        .map((row) =>
          [1, 5].map((cell) => row.querySelectorAll("td")[cell]?.textContent),
        ),
    ).toEqual([
      ["a-beach.jpg", "Files / Photos"],
      ["beach-party.jpg", "Files / Photos / 2026"],
    ]);
    expect(screen.getByText("2 items found in 0.1 s")).toBeInTheDocument();
    expect(status()).toHaveTextContent("2 items");
    expect(
      within(results).getByRole("columnheader", { name: "Folder" }),
    ).not.toHaveAttribute("aria-sort");
  });

  it("searches the current folder and below on demand, the scope kept in the address", async () => {
    api.files.add(fileEntry("beach-list.txt", 20));
    const router = renderAt("/files/Photos?q=beach");
    expect(listedNames(await table("Search results"))).toHaveLength(3);
    const scope = screen.getByRole("radiogroup", { name: "Search in" });
    expect(
      within(scope).getByRole("radio", { name: "Whole drive" }),
    ).toBeChecked();

    fireEvent.click(within(scope).getByRole("radio", { name: "This folder" }));

    expect(addressOf(router)).toBe("/files/Photos?q=beach&scope=folder");
    await waitFor(async () => {
      expect(listedNames(await table("Search results"))).toEqual([
        "a-beach.jpg",
        "beach-party.jpg",
      ]);
    });
    expect(queriesTo("/api/files/search")).toEqual([
      "path=&q=beach",
      "path=Photos&q=beach",
    ]);
    expect(searchBox()).toHaveAttribute(
      "placeholder",
      "Search this folder and below…",
    );
  });

  it("goes back to the whole drive for a new search", async () => {
    const router = renderAt("/files/Photos?q=beach&scope=folder");
    await table("Search results");

    fireEvent.change(searchBox(), { target: { value: "" } });
    await waitFor(() => {
      expect(addressOf(router)).toBe("/files/Photos");
    });
    fireEvent.change(searchBox(), { target: { value: "city" } });

    await waitFor(() => {
      expect(addressOf(router)).toBe("/files/Photos?q=city");
    });
    await waitFor(() => {
      expect(queriesTo("/api/files/search").at(-1)).toBe("path=&q=city");
    });
  });

  it("previews a file result on one click without leaving the results", async () => {
    const router = renderAt("/files?q=beach");
    const results = await table("Search results");

    fireEvent.click(rowOf(results, "beach-party.jpg"));

    const viewer = await screen.findByRole("dialog", {
      name: "Preview of beach-party.jpg",
    });
    expect(addressOf(router)).toBe(
      "/files?q=beach&preview=Photos%2F2026%2Fbeach-party.jpg",
    );
    expect(within(viewer).getByRole("img")).toHaveAttribute(
      "src",
      "/api/files/content?path=Photos%2F2026%2Fbeach-party.jpg",
    );
    fireEvent.click(
      within(viewer).getByRole("button", { name: "Previous image" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Preview of a-beach.jpg" }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(addressOf(router)).toBe("/files?q=beach");
    expect(listedNames(await table("Search results"))).toHaveLength(2);
  });

  it("opens a folder result on one click", async () => {
    const router = renderAt("/files?q=2026");

    fireEvent.click(rowOf(await table("Search results"), "2026"));

    expect(addressOf(router)).toBe("/files/Photos/2026");
    expect(listedNames(await table())).toEqual(["beach-party.jpg"]);
    expect(searchBox()).toHaveValue("");
  });

  it("shows a result in its folder, selected, with Open folder", async () => {
    const router = renderAt("/files?q=beach");
    const results = await table("Search results");

    fireEvent.contextMenu(rowOf(results, "a-beach.jpg"));
    expect(menuLabels().slice(0, 3)).toEqual([
      "Open",
      "Open folder",
      "Download",
    ]);
    chooseInMenu("Open folder");

    await waitFor(() => {
      expect(addressOf(router)).toBe("/files/Photos");
    });
    await waitFor(async () => {
      expect(checkedNames(await table())).toEqual(["a-beach.jpg"]);
    });
    expect(rowOf(await table(), "a-beach.jpg")).toHaveFocus();
  });

  it("leaves the search with Up, and comes back to it with Back", async () => {
    const router = renderAt("/files/Photos");
    await table();
    fireEvent.change(searchBox(), { target: { value: "beach" } });
    await table("Search results");

    fireEvent.click(screen.getByRole("button", { name: "Up" }));
    expect(addressOf(router)).toBe("/files/Photos");
    await waitFor(() => {
      expect(searchBox()).toHaveValue("");
    });
    expect(screen.getByRole("button", { name: "Forward" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(addressOf(router)).toBe("/files/Photos?q=beach");
    await waitFor(() => {
      expect(searchBox()).toHaveValue("beach");
    });
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(addressOf(router)).toBe("/files/Photos");
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
  });

  it("disables New folder, Upload and Paste among the results", async () => {
    renderAt("/files?q=beach");
    await table("Search results");

    expect(tool("New folder")).toBeDisabled();
    expect(tool("Upload")).toBeDisabled();
    expect(tool("Paste")).toBeDisabled();
  });

  it("says when the search was cut by its time limit or its cap", async () => {
    api.files.searchCut = "time";
    api.files.searchElapsedMs = 5000;
    renderAt("/files?q=jpg");

    expect(
      await screen.findByText(
        "3 items found in 5.0 s. The search stopped at its time limit: search one folder or type more to narrow it.",
      ),
    ).toBeInTheDocument();
  });

  it("says when nothing matches, on the drive or in the folder", async () => {
    const router = renderAt("/files/Photos?q=zebra");

    expect(
      await screen.findByText("Nothing named like “zebra” on the drive"),
    ).toBeInTheDocument();
    await act(async () => {
      await router.navigate("/files/Photos?q=zebra&scope=folder");
    });
    expect(
      await screen.findByText(
        "Nothing named like “zebra” in this folder or below",
      ),
    ).toBeInTheDocument();
  });
});

describe("Files, the trash", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  async function trashed(...names: string[]): Promise<void> {
    const grid = await table();
    for (const name of names) {
      check(grid, name);
    }
    fireEvent.click(tool("Delete"));
    await waitFor(() => {
      expect(api.files.trash).toHaveLength(names.length);
    });
  }

  function openTrash(): void {
    fireEvent.click(
      within(navigationPane()).getByRole("button", { name: "Trash" }),
    );
  }

  it("lists the trash with the original place and the date, and restores", async () => {
    const router = renderAt("/files/Photos");
    await trashed("b-city.jpg");

    openTrash();
    expect(addressOf(router)).toBe("/files?view=trash");
    const trash = await screen.findByRole("table", { name: "Trash" });
    expect(within(trash).getAllByRole("row")[1]?.textContent).toContain(
      "b-city.jpgFiles / Photos19 Nov 2026, 19:051.1 MB",
    );
    expect(status()).toHaveTextContent("1 item");

    fireEvent.click(
      within(trash).getByRole("button", { name: "Restore b-city.jpg" }),
    );

    expect(await screen.findByText("The trash is empty")).toBeInTheDocument();
    expect(api.files.has("Photos/b-city.jpg")).toBe(true);
    expect(bodiesTo("/api/files/trash/restore")).toEqual([
      { ids: [expect.stringMatching(/^20261119t190512-/)] },
    ]);
  });

  it("keeps only Empty trash, View and Lock now in its toolbar", async () => {
    renderAt("/files");
    await trashed("backup.zip");
    openTrash();
    await screen.findByRole("table", { name: "Trash" });

    expect(
      within(toolbar())
        .getAllByRole("button")
        .filter((button) => !(button as HTMLButtonElement).disabled)
        .map((button) => button.textContent),
    ).toEqual(["View", "Empty trash", "Lock now"]);
  });

  it("deletes for good only after a confirmation in the page", async () => {
    renderAt("/files");
    await trashed("backup.zip");
    openTrash();
    const trash = await screen.findByRole("table", { name: "Trash" });

    fireEvent.click(
      within(trash).getByRole("button", {
        name: "Delete backup.zip permanently",
      }),
    );
    const question = within(trash).getByRole("group", {
      name: "Delete “backup.zip” for good?",
    });
    expect(api.requestsTo("DELETE")).toEqual([]);
    fireEvent.click(within(question).getByRole("button", { name: "Cancel" }));
    expect(api.files.trash).toHaveLength(1);

    fireEvent.click(
      within(trash).getByRole("button", {
        name: "Delete backup.zip permanently",
      }),
    );
    fireEvent.click(within(trash).getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("The trash is empty")).toBeInTheDocument();
    expect(api.requestsTo("DELETE").map((request) => request.path)).toEqual([
      expect.stringMatching(/^\/api\/files\/trash\/20261119t190512-/),
    ]);
  });

  it("empties the trash after a confirmation", async () => {
    renderAt("/files");
    await trashed("backup.zip", "song.mp3");
    openTrash();
    await screen.findByRole("table", { name: "Trash" });

    fireEvent.click(screen.getByRole("button", { name: "Empty trash" }));
    fireEvent.click(
      within(
        screen.getByRole("group", {
          name: "Delete everything in the trash for good?",
        }),
      ).getByRole("button", { name: "Empty trash" }),
    );

    expect(await screen.findByText("The trash is empty")).toBeInTheDocument();
    expect(api.requestsTo("DELETE", "/api/files/trash")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Empty trash" })).toBeNull();
  });

  it("deletes a folder from the tree and leaves it when it was the current one", async () => {
    const router = renderAt("/files/Photos/2026");
    await table();
    const folders = await screen.findByRole("tree", { name: "Folder tree" });

    fireEvent.contextMenu(
      await within(folders).findByRole("treeitem", { name: /Photos/ }),
    );
    chooseInMenu("Delete");

    await waitFor(() => {
      expect(addressOf(router)).toBe("/files");
    });
    expect(api.files.trash.map((item) => item.originalPath)).toEqual([
      "Photos",
    ]);
  });
});

describe("Files, previews", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("shows an image full screen and steps through the images of the folder", async () => {
    const router = renderAt("/files/Photos");

    fireEvent.click(rowOf(await table(), "a-beach.jpg"));

    const viewer = await screen.findByRole("dialog", {
      name: "Preview of a-beach.jpg",
    });
    expect(addressOf(router)).toBe("/files/Photos?preview=a-beach.jpg");
    expect(within(viewer).getByRole("img")).toHaveAttribute(
      "src",
      "/api/files/content?path=Photos%2Fa-beach.jpg",
    );
    expect(within(viewer).getByText(/^Image · 2\.3 MB · /)).toBeInTheDocument();
    expect(
      within(viewer).queryByRole("button", { name: "Previous image" }),
    ).toBeNull();

    fireEvent.click(within(viewer).getByRole("button", { name: "Next image" }));
    expect(addressOf(router)).toBe("/files/Photos?preview=b-city.jpg");
    fireEvent.keyDown(document, { key: "ArrowLeft" });
    expect(addressOf(router)).toBe("/files/Photos?preview=a-beach.jpg");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(addressOf(router)).toBe("/files/Photos");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers the download when the browser cannot show an image", async () => {
    renderAt("/files/Photos?preview=c-raw.heic");
    const viewer = await screen.findByRole("dialog", {
      name: "Preview of c-raw.heic",
    });

    fireEvent.error(within(viewer).getByRole("img"));

    expect(
      within(viewer).getByText("No preview for this file"),
    ).toBeInTheDocument();
    expect(
      within(viewer).getAllByRole("button", { name: "Download" }),
    ).toHaveLength(2);
  });

  it("opens a PDF in the viewer of the browser", async () => {
    renderAt("/files?preview=report.pdf");
    const viewer = await screen.findByRole("dialog", {
      name: "Preview of report.pdf",
    });

    expect(within(viewer).getByTitle("report.pdf")).toHaveAttribute(
      "src",
      "/api/files/content?path=report.pdf",
    );
  });

  it("plays a video and a sound from the API", async () => {
    const router = renderAt("/files?preview=clip.mp4");
    const video = (
      await screen.findByRole("dialog", { name: "Preview of clip.mp4" })
    ).querySelector("video");
    expect(video).toHaveAttribute("src", "/api/files/content?path=clip.mp4");
    expect(video).toHaveAttribute("controls");

    await act(async () => {
      await router.navigate("/files?preview=song.mp3");
    });
    const audio = (
      await screen.findByRole("dialog", { name: "Preview of song.mp3" })
    ).querySelector("audio");
    expect(audio).toHaveAttribute("src", "/api/files/content?path=song.mp3");
  });

  it("shows a text file as plain text", async () => {
    renderAt("/files?preview=notes.txt");
    const viewer = await screen.findByRole("dialog", {
      name: "Preview of notes.txt",
    });

    expect(
      await within(viewer).findByText(/Buy milk\s+Call the plumber/),
    ).toBeInTheDocument();
    expect(queriesTo("/api/files/text")).toEqual(["path=notes.txt"]);
  });

  it("does not load a text above the preview limit", async () => {
    api.files.add(fileEntry("big.txt", 2 * 1024 ** 2));
    renderAt("/files?preview=big.txt");
    const viewer = await screen.findByRole("dialog", {
      name: "Preview of big.txt",
    });

    expect(
      within(viewer).getByText("Too large to preview here"),
    ).toBeInTheDocument();
    expect(api.requestsTo("GET", "/api/files/text")).toEqual([]);
  });

  it("shows anything else as an icon with its name, size, date and Download", async () => {
    const clicked = downloads();
    renderAt("/files?preview=backup.zip");
    const viewer = await screen.findByRole("dialog", {
      name: "Preview of backup.zip",
    });

    expect(
      within(viewer).getAllByText(/^Archive · 900 B · 19 Nov 2026, 18:02$/),
    ).toHaveLength(2);
    const [download] = within(viewer).getAllByRole("button", {
      name: "Download",
    });
    if (download === undefined) {
      throw new Error("no Download button");
    }
    fireEvent.click(download);
    expect(clicked).toEqual([
      "/api/files/content?path=backup.zip&download=true",
    ]);
  });

  it("previews nothing for a folder or a name that is not there", async () => {
    renderAt("/files?preview=Photos");
    await table();

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("Files on a phone", () => {
  beforeEach(() => {
    api.files.unlocked = true;
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
  });

  async function list(name = "Files"): Promise<HTMLElement> {
    return screen.findByRole("list", { name });
  }

  it("is a list under the breadcrumb and the search, without panes, toolbar or status bar", async () => {
    window.localStorage.setItem(
      VIEW_KEY,
      '{"layout":"icons","preview":{"shown":true}}',
    );
    const router = renderAt("/files");
    const rows = await list();

    expect(screen.queryByRole("grid")).toBeNull();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.queryByRole("tree")).toBeNull();
    expect(screen.queryByRole("complementary", { name: "Preview" })).toBeNull();
    expect(screen.queryByRole("toolbar", { name: "Files actions" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Folder status" })).toBeNull();
    expect(
      screen.getByRole("navigation", { name: "Folders" }),
    ).toHaveTextContent("Files");
    expect(
      screen.getByRole("searchbox", { name: "Search files" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("7 items · 407 GB free of 468 GB"),
    ).toBeInTheDocument();
    expect(
      within(rows).getByRole("button", { name: /^report\.pdf\s*5 MB · / }),
    ).toBeInTheDocument();

    fireEvent.click(within(rows).getByRole("button", { name: /^Photos/ }));
    expect(addressOf(router)).toBe("/files/Photos");
    fireEvent.click(screen.getByRole("button", { name: "Up" }));
    expect(addressOf(router)).toBe("/files");
  });

  it("opens a file full screen on a tap", async () => {
    const rows = await (renderAt("/files"), list());

    fireEvent.click(within(rows).getByRole("button", { name: /^notes\.txt/ }));

    expect(
      await screen.findByRole("dialog", { name: "Preview of notes.txt" }),
    ).toBeInTheDocument();
  });

  it("shows Quick access as a row of chips above the list", async () => {
    api.files.pin("Photos/2026", "Documents");
    const router = renderAt("/files");
    await list();
    const chips = await list("Quick access");

    expect(
      within(chips)
        .getAllByRole("button")
        .map((chip) => chip.textContent),
    ).toEqual(["2026", "Documents"]);
    expect(
      chips.compareDocumentPosition(
        screen.getByRole("list", { name: "Files" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(within(chips).getByRole("button", { name: "2026" }));
    expect(addressOf(router)).toBe("/files/Photos/2026");
    expect(within(chips).getByRole("button", { name: "2026" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows no row of chips while nothing is pinned", async () => {
    renderAt("/files");
    await list();

    expect(screen.queryByRole("list", { name: "Quick access" })).toBeNull();
  });

  it("selects with the check boxes and acts on the selection from a bottom sheet", async () => {
    const router = renderAt("/files");
    const rows = await list();

    fireEvent.click(within(rows).getByLabelText("Select notes.txt"));
    fireEvent.click(within(rows).getByLabelText("Select song.mp3"));
    expect(addressOf(router)).toBe("/files");
    const bar = screen.getByRole("toolbar", { name: "Selection" });
    expect(bar).toHaveTextContent("2 selected");

    fireEvent.click(within(bar).getByRole("button", { name: "Actions" }));
    const sheet = screen.getByRole("dialog", {
      name: "Actions for 2 selected",
    });
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Move", "Copy", "Delete"]);
    fireEvent.click(within(sheet).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(bodiesTo("/api/files/trash")).toEqual([
        { paths: ["notes.txt", "song.mp3"] },
      ]);
    });
    await waitFor(() => {
      expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
    });
  });

  it("clears the selection from its bar", async () => {
    renderAt("/files");
    const rows = await list();
    fireEvent.click(within(rows).getByLabelText("Select notes.txt"));

    fireEvent.click(
      within(screen.getByRole("toolbar", { name: "Selection" })).getByRole(
        "button",
        { name: "Clear" },
      ),
    );

    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
    expect(within(rows).getByLabelText("Select notes.txt")).not.toBeChecked();
  });

  it("puts the actions of one item in a bottom sheet", async () => {
    renderAt("/files");
    const rows = await list();

    fireEvent.click(
      within(rows).getByRole("button", { name: "Actions for notes.txt" }),
    );
    const sheet = screen.getByRole("dialog", { name: "Actions for notes.txt" });
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Download", "Rename", "Move", "Copy", "Delete"]);

    fireEvent.click(within(sheet).getByRole("button", { name: "Delete" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(bodiesTo("/api/files/trash")).toEqual([{ paths: ["notes.txt"] }]);
    });
  });

  it("pins and unpins a folder from its sheet", async () => {
    renderAt("/files");
    const rows = await list();

    fireEvent.click(
      within(rows).getByRole("button", { name: "Actions for Photos" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Pin to Quick access",
      }),
    );
    const chips = await list("Quick access");
    expect(
      within(chips).getByRole("button", { name: "Photos" }),
    ).toBeInTheDocument();

    fireEvent.click(
      within(rows).getByRole("button", { name: "Actions for Photos" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Unpin from Quick access",
      }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("list", { name: "Quick access" })).toBeNull();
    });
  });

  it("moves an item to a folder chosen in a panel", async () => {
    renderAt("/files");
    const rows = await list();
    fireEvent.click(
      within(rows).getByRole("button", { name: "Actions for notes.txt" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Move" }),
    );

    const panel = await screen.findByRole("dialog", { name: "Move to" });
    fireEvent.click(
      await within(panel).findByRole("button", { name: "Photos" }),
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Move here" }));

    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["notes.txt"], destination: "Photos" },
      ]);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Move to" })).toBeNull();
    });
  });

  it("refuses to put a folder inside itself, in the panel", async () => {
    renderAt("/files");
    const rows = await list();
    fireEvent.click(
      within(rows).getByRole("button", { name: "Actions for Photos" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Move" }),
    );

    const panel = await screen.findByRole("dialog", { name: "Move to" });
    expect(
      await within(panel).findByRole("button", { name: "Photos" }),
    ).toBeDisabled();
    fireEvent.click(within(panel).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog", { name: "Move to" })).toBeNull();
  });

  it("renames with the form of the first Files page", async () => {
    renderAt("/files");
    const rows = await list();

    fireEvent.click(
      within(rows).getByRole("button", { name: "Actions for notes.txt" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Rename",
      }),
    );
    const form = screen.getByRole("form", { name: "Rename notes.txt" });
    fireEvent.change(within(form).getByLabelText("New name"), {
      target: { value: "todo.txt" },
    });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(bodiesTo("/api/files/rename")).toEqual([
        { path: "notes.txt", name: "todo.txt" },
      ]);
    });
    await waitFor(() => {
      expect(screen.queryByRole("form")).toBeNull();
    });
  });

  it("keeps the other actions in a sheet opened beside the search", async () => {
    const router = renderAt("/files");
    await list();
    const picker = screen.getByLabelText<HTMLInputElement>("Files to upload");
    const opened = vi.spyOn(picker, "click");

    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    const sheet = screen.getByRole("dialog", { name: "More actions" });
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual([
      "New folder",
      "Upload",
      "Sort by name · ascending",
      "Sort by date modified",
      "Sort by type",
      "Sort by size",
      "Show hidden items",
      "Trash",
      "Lock now",
    ]);

    fireEvent.click(within(sheet).getByRole("button", { name: "Upload" }));
    expect(opened).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.change(picker, { target: { files: [fileOf("from-phone.jpg")] } });
    await waitFor(() => {
      expect(api.files.uploaded).toEqual([
        { folder: "", name: "from-phone.jpg", size: 10 },
      ]);
    });

    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "New folder",
      }),
    );
    expect(
      screen.getByRole("form", { name: "New folder" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "More actions" })).getByRole(
        "button",
        { name: "Trash" },
      ),
    );
    expect(addressOf(router)).toBe("/files?view=trash");
  });

  it("sorts and shows hidden items from that sheet", async () => {
    renderAt("/files");
    await list();
    const names = (): (string | undefined)[] =>
      within(screen.getByRole("list", { name: "Files" }))
        .getAllByRole("checkbox")
        .map((box) => box.getAttribute("aria-label")?.replace("Select ", ""));

    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Sort by size" }));
    expect(names().slice(2)).toEqual([
      "backup.zip",
      "notes.txt",
      "song.mp3",
      "report.pdf",
      "clip.mp4",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Show hidden items" }));
    await waitFor(() => {
      expect(names()).toContain(".secret");
    });
  });

  it("searches the whole drive, then this folder on demand", async () => {
    const router = renderAt("/files/Photos");
    await list();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search files" }), {
      target: { value: "beach" },
    });
    const results = await list("Search results");
    expect(
      within(results).getByRole("button", {
        name: /^beach-party\.jpg\s*Files \/ Photos \/ 2026 · /,
      }),
    ).toBeInTheDocument();
    expect(queriesTo("/api/files/search")).toEqual(["path=&q=beach"]);

    fireEvent.click(screen.getByRole("radio", { name: "This folder" }));
    expect(addressOf(router)).toBe("/files/Photos?q=beach&scope=folder");
  });

  it("lists the trash as cards with their actions, and empties it from the sheet", async () => {
    renderAt("/files");
    const rows = await list();
    fireEvent.click(
      within(rows).getByRole("button", { name: "Actions for song.mp3" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete",
      }),
    );
    await waitFor(() => {
      expect(api.files.trash).toHaveLength(1);
    });

    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Trash" }));

    const trash = await list("Trash");
    expect(trash).toHaveTextContent("song.mp3Files · 19 Nov 2026, 19:05");
    expect(
      within(trash).getByRole("button", { name: "Restore song.mp3" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "More actions" }));
    expect(
      within(screen.getByRole("dialog", { name: "More actions" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Empty trash", "Lock now"]);
    fireEvent.click(screen.getByRole("button", { name: "Empty trash" }));
    expect(await screen.findByText("The trash is empty")).toBeInTheDocument();
  });
});
