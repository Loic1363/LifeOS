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

function bodiesTo(path: string, method = "POST"): unknown[] {
  return api.requestsTo(method, path).map((request) => request.body);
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
  it("reads the folder, the view, the search and the preview", () => {
    expect(filesLocationOf(undefined, new URLSearchParams())).toEqual({
      path: "",
      view: "folder",
      query: "",
      preview: null,
    });
    expect(
      filesLocationOf(
        "Photos/2026/",
        new URLSearchParams("q=%20beach%20&preview=a.jpg"),
      ),
    ).toEqual({
      path: "Photos/2026",
      view: "folder",
      query: "beach",
      preview: "a.jpg",
    });
    expect(
      filesLocationOf(undefined, new URLSearchParams("view=trash")).view,
    ).toBe("trash");
  });

  it("writes it back, encoding each folder name", () => {
    const folder = { path: "", view: "folder", query: "", preview: null };
    expect(filesHref({ ...folder, view: "folder" })).toBe("/files");
    expect(
      filesHref({ ...folder, view: "folder", path: "Photos/été #1" }),
    ).toBe("/files/Photos/%C3%A9t%C3%A9%20%231");
    expect(
      filesHref({ ...folder, view: "folder", path: "Photos", query: "sea" }),
    ).toBe("/files/Photos?q=sea");
    expect(filesHref({ ...folder, view: "trash" })).toBe("/files?view=trash");
  });
});

describe("Files, closed", () => {
  it('sits in the sidebar above "Others" and opens at /files', async () => {
    api.files.unlocked = true;
    const router = renderAt("/");
    const links = within(screen.getByRole("navigation", { name: "Main" }))
      .getAllByRole("link")
      .map((link) => link.textContent);

    expect(links.slice(-3)).toEqual(["Files", "Style guide", "Settings"]);
    fireEvent.click(screen.getByRole("link", { name: "Files" }));
    expect(addressOf(router)).toBe("/files");
    await table();
    expect(screen.getByRole("link", { name: "Files" })).toHaveAttribute(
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

    fireEvent.click(screen.getByRole("button", { name: "Lock now" }));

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
    fireEvent.doubleClick(rowOf(grid, "Photos"));

    expect(
      await screen.findByRole("heading", { name: "Files are locked" }),
    ).toBeInTheDocument();
  });
});

describe("Files, the folder", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("lists folders first with kind, size and date, and the free space", async () => {
    renderAt("/files");
    const grid = await table();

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
        .slice(2)
        .map((cell) => cell.textContent),
    ).toEqual(["PDF", "5 MB", "12 Nov 2026, 10:00"]);
    expect(rowOf(grid, "Photos").querySelectorAll("td")[3]).toHaveTextContent(
      "—",
    );
    expect(screen.getByText("407 GB free of 468 GB")).toBeInTheDocument();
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

  it("opens a folder on a double click and comes back by the breadcrumb", async () => {
    const router = renderAt("/files");

    fireEvent.doubleClick(rowOf(await table(), "Photos"));
    expect(addressOf(router)).toBe("/files/Photos");
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("a-beach.jpg");
    });
    const trail = screen.getByRole("navigation", { name: "Folders" });
    expect(within(trail).getByText("Photos")).toHaveAttribute(
      "aria-current",
      "page",
    );

    fireEvent.click(within(trail).getByRole("link", { name: "Files" }));
    expect(addressOf(router)).toBe("/files");
  });

  it("says when the folder is empty or does not exist", async () => {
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

    fireEvent.click(screen.getByRole("switch", { name: "Show hidden" }));

    await waitFor(async () => {
      expect(listedNames(await table())).toContain(".secret");
    });
    expect(api.requestsTo("GET", "/api/files/entries").at(-1)?.query).toContain(
      "hidden=true",
    );
    expect(window.localStorage.getItem("lifeos.files.view")).toBe(
      '{"layout":"list","showHidden":true}',
    );
  });

  it("switches to a grid with thumbnails for pictures and icons for the rest", async () => {
    renderAt("/files/Photos");
    await table();

    fireEvent.click(screen.getByRole("radio", { name: "Grid" }));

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
    expect(window.localStorage.getItem("lifeos.files.view")).toContain("grid");
  });

  it("falls back on the icon when a thumbnail cannot be loaded", async () => {
    window.localStorage.setItem(
      "lifeos.files.view",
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

describe("Files, the selection", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("selects with the pointer and offers the actions that fit", async () => {
    renderAt("/files");
    const grid = await table();

    fireEvent.click(rowOf(grid, "notes.txt"));
    const bar = screen.getByRole("toolbar", { name: "Selection" });
    expect(bar).toHaveTextContent("1 selected");
    expect(rowOf(grid, "notes.txt")).toHaveAttribute("aria-selected", "true");
    expect(
      within(bar)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Download", "Rename", "Move", "Copy", "Delete", "Clear"]);

    fireEvent.click(rowOf(grid, "song.mp3"), { ctrlKey: true });
    expect(bar).toHaveTextContent("2 selected");
    expect(within(bar).queryByRole("button", { name: "Download" })).toBeNull();
    expect(within(bar).queryByRole("button", { name: "Rename" })).toBeNull();

    fireEvent.click(rowOf(grid, "backup.zip"), { shiftKey: true });
    expect(bar).toHaveTextContent("5 selected");

    fireEvent.click(within(bar).getByRole("button", { name: "Clear" }));
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
  });

  it("selects with the check boxes, one by one and all at once", async () => {
    renderAt("/files");
    const grid = await table();

    fireEvent.click(within(grid).getByLabelText("Select notes.txt"));
    fireEvent.click(within(grid).getByLabelText("Select song.mp3"));
    expect(screen.getByRole("toolbar")).toHaveTextContent("2 selected");

    fireEvent.click(within(grid).getByLabelText("Select all"));
    expect(screen.getByRole("toolbar")).toHaveTextContent("7 selected");
    fireEvent.click(within(grid).getByLabelText("Select all"));
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("selects, extends and deletes with the keyboard", async () => {
    renderAt("/files");
    const grid = await table();
    const first = rowOf(grid, "Documents");
    first.focus();

    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(rowOf(grid, "Documents")).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(grid, { key: "End" });
    expect(rowOf(grid, "song.mp3")).toHaveFocus();
    fireEvent.keyDown(grid, { key: "ArrowUp", shiftKey: true });
    expect(screen.getByRole("toolbar")).toHaveTextContent("2 selected");

    fireEvent.keyDown(grid, { key: "Delete" });

    await waitFor(() => {
      expect(bodiesTo("/api/files/trash")).toEqual([
        { paths: ["report.pdf", "song.mp3"] },
      ]);
    });
    await waitFor(async () => {
      expect(listedNames(await table())).not.toContain("song.mp3");
    });
  });

  it("opens the focused item with Enter and renames it with F2", async () => {
    const router = renderAt("/files");
    const grid = await table();

    fireEvent.click(rowOf(grid, "notes.txt"));
    fireEvent.keyDown(grid, { key: "F2" });
    expect(
      screen.getByRole("form", { name: "Rename notes.txt" }),
    ).toBeInTheDocument();

    fireEvent.click(rowOf(grid, "Photos"));
    fireEvent.keyDown(grid, { key: "Enter" });
    expect(addressOf(router)).toBe("/files/Photos");
  });

  it("moves the selection to the trash with Delete", async () => {
    renderAt("/files");
    const grid = await table();

    fireEvent.click(rowOf(grid, "backup.zip"));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(async () => {
      expect(listedNames(await table())).not.toContain("backup.zip");
    });
    expect(api.files.trash.map((item) => item.originalPath)).toEqual([
      "backup.zip",
    ]);
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
  });

  it("downloads the selected file through the API", async () => {
    const clicked: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(`${this.getAttribute("href") ?? ""}|${this.download}`);
    });
    renderAt("/files");

    fireEvent.click(rowOf(await table(), "report.pdf"));
    fireEvent.click(screen.getByRole("button", { name: "Download" }));

    expect(clicked).toEqual([
      "/api/files/content?path=report.pdf&download=true|",
    ]);
  });

  it("renames an item, and shows why a name is refused", async () => {
    renderAt("/files");
    const grid = await table();
    fireEvent.click(rowOf(grid, "notes.txt"));
    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    const form = screen.getByRole("form", { name: "Rename notes.txt" });
    const field = within(form).getByLabelText("New name");
    expect(field).toHaveValue("notes.txt");

    fireEvent.change(field, { target: { value: "song.mp3" } });
    fireEvent.click(within(form).getByRole("button", { name: "Rename" }));
    expect(await within(form).findByRole("alert")).toHaveTextContent(
      "“song.mp3” already exists here",
    );

    fireEvent.change(field, { target: { value: " todo.txt " } });
    fireEvent.submit(form);
    await waitFor(async () => {
      expect(listedNames(await table())).toContain("todo.txt");
    });
    expect(bodiesTo("/api/files/rename").at(-1)).toEqual({
      path: "notes.txt",
      name: "todo.txt",
    });
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("creates a folder in the current one", async () => {
    renderAt("/files/Photos");
    await table();

    fireEvent.click(screen.getByRole("button", { name: "New folder" }));
    const form = screen.getByRole("form", { name: "New folder" });
    expect(within(form).getByRole("button", { name: "Create" })).toBeDisabled();
    fireEvent.change(within(form).getByLabelText("Folder name"), {
      target: { value: "Holidays" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Create" }));

    await waitFor(async () => {
      expect(listedNames(await table())).toContain("Holidays");
    });
    expect(bodiesTo("/api/files/folders")).toEqual([
      { path: "Photos", name: "Holidays" },
    ]);
  });

  it("gives up a name on Cancel or Escape", async () => {
    renderAt("/files");
    await table();

    fireEvent.click(screen.getByRole("button", { name: "New folder" }));
    fireEvent.keyDown(screen.getByLabelText("Folder name"), { key: "Escape" });
    expect(screen.queryByRole("form")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "New folder" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("form")).toBeNull();
    expect(bodiesTo("/api/files/folders")).toEqual([]);
  });

  it("moves the selection to a folder chosen in a panel", async () => {
    renderAt("/files");
    const grid = await table();
    fireEvent.click(rowOf(grid, "notes.txt"));
    fireEvent.click(rowOf(grid, "song.mp3"), { ctrlKey: true });

    fireEvent.click(screen.getByRole("button", { name: "Move" }));
    const panel = await screen.findByRole("dialog", { name: "Move to" });
    fireEvent.click(
      await within(panel).findByRole("button", { name: "Photos" }),
    );
    expect(
      within(
        within(panel).getByRole("navigation", { name: "Destination" }),
      ).getByText("Photos"),
    ).toHaveAttribute("aria-current", "page");
    fireEvent.click(within(panel).getByRole("button", { name: "Move here" }));

    await waitFor(() => {
      expect(bodiesTo("/api/files/move")).toEqual([
        { paths: ["notes.txt", "song.mp3"], destination: "Photos" },
      ]);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Move to" })).toBeNull();
    });
    expect(api.files.has("Photos/notes.txt")).toBe(true);
    expect(listedNames(await table())).not.toContain("notes.txt");
  });

  it("copies and keeps both when the name is taken", async () => {
    renderAt("/files");
    fireEvent.click(rowOf(await table(), "notes.txt"));

    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    const panel = await screen.findByRole("dialog", { name: "Copy to" });
    fireEvent.click(within(panel).getByRole("button", { name: "Copy here" }));

    await waitFor(async () => {
      expect(listedNames(await table())).toContain("notes (2).txt");
    });
    expect(listedNames(await table())).toContain("notes.txt");
    expect(bodiesTo("/api/files/copy")).toEqual([
      { paths: ["notes.txt"], destination: "" },
    ]);
  });

  it("refuses to put a folder inside itself", async () => {
    renderAt("/files");
    fireEvent.click(rowOf(await table(), "Photos"));

    fireEvent.click(screen.getByRole("button", { name: "Move" }));
    const panel = await screen.findByRole("dialog", { name: "Move to" });
    expect(
      await within(panel).findByRole("button", { name: "Photos" }),
    ).toBeDisabled();
    fireEvent.click(within(panel).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog", { name: "Move to" })).toBeNull();
  });

  it("moves dragged items onto a folder, the whole selection at once", async () => {
    renderAt("/files");
    const grid = await table();
    fireEvent.click(rowOf(grid, "notes.txt"));
    fireEvent.click(rowOf(grid, "song.mp3"), { ctrlKey: true });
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

  it("does not take a file for a drop target", async () => {
    renderAt("/files");
    const grid = await table();
    const dataTransfer = transferOf();

    fireEvent.dragStart(rowOf(grid, "song.mp3"), { dataTransfer });
    fireEvent.dragOver(rowOf(grid, "notes.txt"), { dataTransfer });
    fireEvent.drop(rowOf(grid, "notes.txt"), { dataTransfer });

    expect(rowOf(grid, "notes.txt")).toHaveAttribute(
      "data-drop-target",
      "false",
    );
    expect(bodiesTo("/api/files/move")).toEqual([]);
  });
});

describe("Files, uploads", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("uploads the chosen files into the current folder, one request each", async () => {
    renderAt("/files/Photos");
    await table();

    fireEvent.change(screen.getByLabelText("Files to upload"), {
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
      expect(within(uploads).getAllByText("Cancelled")).toHaveLength(2);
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

describe("Files, search and trash", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("searches the folder and below, and says where each result is", async () => {
    const router = renderAt("/files");
    await table();

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search this folder" }),
      {
        target: { value: "beach" },
      },
    );

    const results = await table("Search results");
    expect(addressOf(router)).toBe("/files?q=beach");
    expect(listedNames(results)).toEqual([
      "a-beach.jpgFiles / Photos",
      "beach-party.jpgFiles / Photos / 2026",
    ]);
    expect(screen.getByText("2 items found in 0.1 s")).toBeInTheDocument();
    expect(
      api
        .requestsTo("GET", "/api/files/search")
        .map((request) => request.query),
    ).toEqual(["path=&q=beach"]);

    fireEvent.doubleClick(rowOf(results, "beach-party.jpg"));
    expect(addressOf(router)).toBe(
      "/files/Photos/2026?preview=beach-party.jpg",
    );
  });

  it("says when the search was cut by its time limit or its cap", async () => {
    api.files.searchCut = "time";
    api.files.searchElapsedMs = 5000;
    renderAt("/files?q=jpg");

    expect(
      await screen.findByText(
        "3 items found in 5.0 s. The search stopped at its time limit: open a subfolder to narrow it.",
      ),
    ).toBeInTheDocument();
  });

  it("says when nothing matches", async () => {
    renderAt("/files/Photos?q=zebra");

    expect(
      await screen.findByText(
        "Nothing named like “zebra” in this folder or below",
      ),
    ).toBeInTheDocument();
  });

  it("lists the trash with the original place and the date, and restores", async () => {
    const router = renderAt("/files/Photos");
    fireEvent.click(rowOf(await table(), "b-city.jpg"));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(api.files.trash).toHaveLength(1);
    });

    fireEvent.click(screen.getByRole("button", { name: "Trash" }));
    expect(addressOf(router)).toBe("/files?view=trash");
    const trash = await screen.findByRole("table", { name: "Trash" });
    expect(within(trash).getAllByRole("row")[1]?.textContent).toContain(
      "b-city.jpgFiles / Photos19 Nov 2026, 19:051.1 MB",
    );

    fireEvent.click(
      within(trash).getByRole("button", { name: "Restore b-city.jpg" }),
    );

    expect(await screen.findByText("The trash is empty")).toBeInTheDocument();
    expect(api.files.has("Photos/b-city.jpg")).toBe(true);
    expect(bodiesTo("/api/files/trash/restore")).toEqual([
      { ids: [expect.stringMatching(/^20261119t190512-/)] },
    ]);
  });

  it("deletes for good only after a confirmation in the page", async () => {
    api.files.unlocked = true;
    renderAt("/files");
    fireEvent.click(rowOf(await table(), "backup.zip"));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(api.files.trash).toHaveLength(1);
    });
    fireEvent.click(screen.getByRole("button", { name: "Trash" }));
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
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("The trash is empty")).toBeInTheDocument();
    expect(api.requestsTo("DELETE").map((request) => request.path)).toEqual([
      expect.stringMatching(/^\/api\/files\/trash\/20261119t190512-/),
    ]);
  });

  it("empties the trash after a confirmation", async () => {
    renderAt("/files");
    const grid = await table();
    fireEvent.click(rowOf(grid, "backup.zip"));
    fireEvent.click(rowOf(grid, "song.mp3"), { ctrlKey: true });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(api.files.trash).toHaveLength(2);
    });
    fireEvent.click(screen.getByRole("button", { name: "Trash" }));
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
});

describe("Files, previews", () => {
  beforeEach(() => {
    api.files.unlocked = true;
  });

  it("shows an image full screen and steps through the images of the folder", async () => {
    const router = renderAt("/files/Photos");

    fireEvent.doubleClick(rowOf(await table(), "a-beach.jpg"));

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
    expect(
      api.requestsTo("GET", "/api/files/text").map((request) => request.query),
    ).toEqual(["path=notes.txt"]);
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
    const clicked: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this.getAttribute("href") ?? "");
    });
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

  it("lists the folder as rows that open on a tap, without the grid switch", async () => {
    window.localStorage.setItem(
      "lifeos.files.view",
      '{"layout":"grid","showHidden":false}',
    );
    const router = renderAt("/files");
    const list = await screen.findByRole("list", { name: "Files" });

    expect(screen.queryByRole("grid")).toBeNull();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.queryByRole("radio", { name: "Grid" })).toBeNull();
    expect(
      within(list).getByRole("button", { name: /^report\.pdf\s*5 MB · / }),
    ).toBeInTheDocument();

    fireEvent.click(within(list).getByRole("button", { name: /^Photos/ }));
    expect(addressOf(router)).toBe("/files/Photos");
  });

  it("opens a file full screen on a tap", async () => {
    renderAt("/files");
    const list = await screen.findByRole("list", { name: "Files" });

    fireEvent.click(within(list).getByRole("button", { name: /^notes\.txt/ }));

    expect(
      await screen.findByRole("dialog", { name: "Preview of notes.txt" }),
    ).toBeInTheDocument();
  });

  it("puts the actions of an item in a bottom sheet", async () => {
    renderAt("/files");
    const list = await screen.findByRole("list", { name: "Files" });

    fireEvent.click(
      within(list).getByRole("button", { name: "Actions for notes.txt" }),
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
    await waitFor(() => {
      expect(
        within(screen.getByRole("list", { name: "Files" })).queryByRole(
          "button",
          { name: /^notes\.txt/ },
        ),
      ).toBeNull();
    });
  });

  it("renames from the sheet and uploads from the file picker", async () => {
    renderAt("/files");
    const list = await screen.findByRole("list", { name: "Files" });

    fireEvent.click(
      within(list).getByRole("button", { name: "Actions for Photos" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Rename",
      }),
    );
    expect(
      screen.getByRole("form", { name: "Rename Photos" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Files to upload"), {
      target: { files: [fileOf("from-phone.jpg")] },
    });
    await waitFor(() => {
      expect(api.files.uploaded).toEqual([
        { folder: "", name: "from-phone.jpg", size: 10 },
      ]);
    });
  });

  it("lists the trash as cards with their actions", async () => {
    renderAt("/files");
    const list = await screen.findByRole("list", { name: "Files" });
    fireEvent.click(
      within(list).getByRole("button", { name: "Actions for song.mp3" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete",
      }),
    );
    await waitFor(() => {
      expect(api.files.trash).toHaveLength(1);
    });

    fireEvent.click(screen.getByRole("button", { name: "Trash" }));

    const trash = await screen.findByRole("list", { name: "Trash" });
    expect(trash).toHaveTextContent("song.mp3Files · 19 Nov 2026, 19:05");
    expect(
      within(trash).getByRole("button", { name: "Restore song.mp3" }),
    ).toBeInTheDocument();
  });
});
