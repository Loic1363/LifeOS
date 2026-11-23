import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchBox, SEARCH_PAUSE_MILLISECONDS } from "./SearchBox";

function box(): HTMLElement {
  return screen.getByRole("searchbox", { name: "Search files" });
}

function type(text: string): void {
  fireEvent.change(box(), { target: { value: text } });
}

function pause(): void {
  act(() => {
    vi.advanceTimersByTime(SEARCH_PAUSE_MILLISECONDS);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SearchBox", () => {
  it("searches once the typing pauses, with the text trimmed", () => {
    const onSearch = vi.fn();
    render(<SearchBox query="" scope="drive" onSearch={onSearch} />);

    type("be");
    type(" beach ");
    expect(onSearch).not.toHaveBeenCalled();
    pause();

    expect(onSearch.mock.calls).toEqual([["beach"]]);
  });

  it("does not search again for the text it already sent", () => {
    const onSearch = vi.fn();
    render(<SearchBox query="beach" scope="drive" onSearch={onSearch} />);

    type("beach ");
    pause();

    expect(onSearch).not.toHaveBeenCalled();
    expect(box()).toHaveValue("beach ");
  });

  it("says where it searches", () => {
    const { rerender } = render(
      <SearchBox query="" scope="drive" onSearch={vi.fn()} />,
    );
    expect(box()).toHaveAttribute("placeholder", "Search the whole drive…");

    rerender(<SearchBox query="" scope="folder" onSearch={vi.fn()} />);
    expect(box()).toHaveAttribute(
      "placeholder",
      "Search this folder and below…",
    );
  });

  it("keeps what is typed while an earlier search of its own arrives", () => {
    const onSearch = vi.fn();
    const { rerender } = render(
      <SearchBox query="" scope="drive" onSearch={onSearch} />,
    );
    type("b");
    pause();
    type("be");
    pause();
    type("bea");

    rerender(<SearchBox query="b" scope="drive" onSearch={onSearch} />);
    expect(box()).toHaveValue("bea");
    rerender(<SearchBox query="be" scope="drive" onSearch={onSearch} />);
    expect(box()).toHaveValue("bea");

    pause();
    expect(onSearch.mock.calls).toEqual([["b"], ["be"], ["bea"]]);
  });

  it("takes the text of a search it did not send, and empties with it", () => {
    const onSearch = vi.fn();
    const { rerender } = render(
      <SearchBox query="" scope="drive" onSearch={onSearch} />,
    );
    type("beach");
    pause();
    rerender(<SearchBox query="beach" scope="drive" onSearch={onSearch} />);

    rerender(<SearchBox query="" scope="drive" onSearch={onSearch} />);
    expect(box()).toHaveValue("");
    rerender(<SearchBox query="city" scope="drive" onSearch={onSearch} />);
    expect(box()).toHaveValue("city");

    pause();
    expect(onSearch.mock.calls).toEqual([["beach"]]);
  });

  it("empties again when the search it sent is left for the text it had before", () => {
    const onSearch = vi.fn();
    const { rerender } = render(
      <SearchBox query="" scope="drive" onSearch={onSearch} />,
    );
    type("beach");
    pause();
    rerender(<SearchBox query="beach" scope="drive" onSearch={onSearch} />);

    rerender(<SearchBox query="" scope="drive" onSearch={onSearch} />);
    type("city");
    pause();

    expect(onSearch.mock.calls).toEqual([["beach"], ["city"]]);
  });
});
