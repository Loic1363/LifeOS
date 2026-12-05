import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Cover } from "./Cover/Cover";
import { MediaTile } from "./MediaTile/MediaTile";
import {
  SearchCombobox,
  type SearchComboboxProps,
} from "./SearchCombobox/SearchCombobox";
import { SelectField } from "./SelectField/SelectField";
import { VideoThumbnail } from "./VideoThumbnail/VideoThumbnail";

const OPTIONS = [
  { key: "526", title: "The Office", detail: "2005–2013 · NBC" },
  {
    key: "1292",
    title: "The Office",
    detail: "2001–2003 · BBC Two",
    note: "In your library",
    disabled: true,
  },
  { key: "431", title: "Friends", detail: "1994–2004 · NBC" },
];

function renderSearch(overrides: Partial<SearchComboboxProps> = {}) {
  const handlers = {
    onChange: vi.fn(),
    onSelect: vi.fn(),
    onRetry: vi.fn(),
  };
  render(
    <SearchCombobox
      label="Search a series to add"
      value="office"
      state="found"
      options={OPTIONS}
      emptyMessage="No series found."
      failureMessage="The series catalog can't be reached."
      {...handlers}
      {...overrides}
    />,
  );
  const input = screen.getByRole("combobox", {
    name: "Search a series to add",
  });
  fireEvent.focus(input);
  return { input, ...handlers };
}

describe("Cover", () => {
  it("shows the stored image with the title as its description", () => {
    render(<Cover title="The Office" src="/api/learning/covers/1" />);
    const image = screen.getByRole("img", { name: "Cover of The Office" });
    expect(image).toHaveAttribute("src", "/api/learning/covers/1");
    expect(image.parentElement).toHaveAttribute("data-state", "image");
  });

  it("shows a neutral placeholder with the title when there is no cover", () => {
    render(<Cover title="Veiller sur elle" src={null} size="md" />);
    const placeholder = screen.getByRole("img", {
      name: "No cover for Veiller sur elle",
    });
    expect(placeholder).toHaveTextContent("Veiller sur elle");
    expect(placeholder.parentElement).toHaveAttribute(
      "data-state",
      "placeholder",
    );
    expect(placeholder.parentElement).toHaveAttribute("data-size", "md");
  });

  it("falls back to the placeholder when the image cannot be loaded", () => {
    render(<Cover title="The Office" src="/api/learning/covers/9" />);
    fireEvent.error(screen.getByRole("img", { name: "Cover of The Office" }));
    expect(
      screen.getByRole("img", { name: "No cover for The Office" }),
    ).toBeInTheDocument();
  });
});

describe("VideoThumbnail", () => {
  const SOURCE = "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg";

  function loadWithWidth(image: HTMLElement, naturalWidth: number): void {
    Object.defineProperty(image, "naturalWidth", { value: naturalWidth });
    fireEvent.load(image);
  }

  it("shows the image of YouTube with the title as its description, without sending a referrer", () => {
    render(<VideoThumbnail title="Why harbours silt up" src={SOURCE} />);
    const image = screen.getByRole("img", {
      name: "Thumbnail of Why harbours silt up",
    });

    expect(image).toHaveAttribute("src", SOURCE);
    expect(image).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(image.parentElement).toHaveAttribute("data-state", "image");
    expect(image.parentElement).toHaveAttribute("data-size", "md");
  });

  it("keeps a real image once it is loaded", () => {
    render(<VideoThumbnail title="Why harbours silt up" src={SOURCE} />);
    loadWithWidth(
      screen.getByRole("img", { name: "Thumbnail of Why harbours silt up" }),
      320,
    );

    expect(
      screen.getByRole("img", { name: "Thumbnail of Why harbours silt up" }),
    ).toBeInTheDocument();
  });

  it("shows a neutral placeholder without a source, when the image fails, and for the stand-in image of an unknown video", () => {
    const { unmount } = render(
      <VideoThumbnail title="A sample" src={null} size="sm" />,
    );
    const placeholder = screen.getByRole("img", {
      name: "No thumbnail for A sample",
    });
    expect(placeholder.parentElement).toHaveAttribute(
      "data-state",
      "placeholder",
    );
    expect(placeholder.parentElement).toHaveAttribute("data-size", "sm");
    unmount();

    const failing = render(<VideoThumbnail title="A sample" src={SOURCE} />);
    fireEvent.error(screen.getByRole("img", { name: "Thumbnail of A sample" }));
    expect(
      screen.getByRole("img", { name: "No thumbnail for A sample" }),
    ).toBeInTheDocument();
    failing.unmount();

    render(<VideoThumbnail title="A sample" src={SOURCE} />);
    loadWithWidth(
      screen.getByRole("img", { name: "Thumbnail of A sample" }),
      120,
    );
    expect(
      screen.getByRole("img", { name: "No thumbnail for A sample" }),
    ).toBeInTheDocument();
  });

  it("keeps the smallest real thumbnail of YouTube, which has the size of the stand-in", () => {
    const smallest = "https://i.ytimg.com/vi/aB3_dE-9xYz/default.jpg";
    render(<VideoThumbnail title="A sample" src={smallest} />);
    loadWithWidth(
      screen.getByRole("img", { name: "Thumbnail of A sample" }),
      120,
    );

    expect(
      screen.getByRole("img", { name: "Thumbnail of A sample" }),
    ).toBeInTheDocument();
  });
});

describe("MediaTile", () => {
  it("shows the cover, the title and its lines, and opens from the title", () => {
    const onOpen = vi.fn();
    render(
      <MediaTile
        title="The Office"
        coverSrc={null}
        lines={["S3 · E12 of 26", "112 of 201 episodes"]}
        layout="feature"
        openLabel="Open The Office"
        onOpen={onOpen}
        action={<button type="button">Mark S3 E13 watched</button>}
      />,
    );
    const tile = screen.getByRole("article");
    expect(tile).toHaveAttribute("data-layout", "feature");
    expect(within(tile).getByRole("heading")).toHaveTextContent("The Office");
    expect(tile).toHaveTextContent("S3 · E12 of 26");
    expect(tile).toHaveTextContent("112 of 201 episodes");
    expect(
      within(tile).getByRole("button", { name: "Mark S3 E13 watched" }),
    ).toBeInTheDocument();

    fireEvent.click(
      within(tile).getByRole("button", { name: "Open The Office" }),
    );
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("uses a small cover in a list row", () => {
    render(
      <MediaTile
        title="Friends"
        coverSrc={null}
        lines={[]}
        layout="row"
        openLabel="Open Friends"
        onOpen={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("img", { name: "No cover for Friends" }).parentElement,
    ).toHaveAttribute("data-size", "sm");
  });
});

describe("SearchCombobox", () => {
  it("lists the results with their detail and note once the field has focus", () => {
    const { input } = renderSearch();
    const list = screen.getByRole("listbox", {
      name: "Search a series to add results",
    });
    const options = within(list).getAllByRole("option");

    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(options.map((option) => option.textContent)).toEqual([
      "The Office2005–2013 · NBC",
      "The Office2001–2003 · BBC TwoIn your library",
      "Friends1994–2004 · NBC",
    ]);
    expect(options[1]).toHaveAttribute("aria-disabled", "true");
  });

  it("moves through the results with the arrows, skipping a disabled one, and selects with Enter", () => {
    const { input, onSelect } = renderSearch();

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent(
      "Friends",
    );
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent(
      "2005–2013",
    );
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onSelect).toHaveBeenCalledWith("526");
  });

  it("selects a result on click, never a disabled one", () => {
    const { onSelect } = renderSearch();
    const [first, second] = screen.getAllByRole("option");

    fireEvent.click(second ?? document.body);
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(first ?? document.body);
    expect(onSelect).toHaveBeenCalledWith("526");
  });

  it("reports what is typed", () => {
    const { input, onChange } = renderSearch();
    fireEvent.change(input, { target: { value: "friends" } });
    expect(onChange).toHaveBeenCalledWith("friends");
  });

  it("says that it is searching", () => {
    renderSearch({ state: "searching", options: [] });
    expect(screen.getByRole("status")).toHaveTextContent("Searching…");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("says that the search failed and offers to try again, with its footer", () => {
    const { onRetry } = renderSearch({
      state: "failed",
      options: [],
      footer: <button type="button">Enter a book by hand</button>,
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The series catalog can't be reached.",
    );
    expect(
      screen.getByRole("button", { name: "Enter a book by hand" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("says when nothing was found", () => {
    renderSearch({ options: [] });
    expect(screen.getByRole("status")).toHaveTextContent("No series found.");
  });

  it("stays closed while there is nothing to search", () => {
    const { input } = renderSearch({ state: "idle", value: "" });
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes on Escape", () => {
    const { input } = renderSearch();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});

describe("SelectField", () => {
  it("groups its options and reports the chosen value", () => {
    const onChange = vi.fn();
    render(
      <SelectField
        label="Episode watched"
        value="11"
        groups={[
          {
            label: "Season 1",
            options: [
              { value: "11", label: "S1 E1 · Pilot" },
              { value: "12", label: "S1 E2 · Diversity Day" },
            ],
          },
          {
            label: "Season 2",
            options: [{ value: "21", label: "S2 E1 · The Dundies" }],
          },
        ]}
        onChange={onChange}
      />,
    );
    const select = screen.getByRole("combobox", { name: "Episode watched" });
    expect(within(select).getAllByRole("option")).toHaveLength(3);
    expect(within(select).getAllByRole("group")).toHaveLength(2);

    fireEvent.change(select, { target: { value: "21" } });
    expect(onChange).toHaveBeenCalledWith("21");
  });
});
