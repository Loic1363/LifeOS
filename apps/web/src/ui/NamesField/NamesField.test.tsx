import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { NamesField, type NamesFieldProps } from "./NamesField";
import {
  completedPart,
  completesAName,
  foldName,
  nameBeingTyped,
  namesOf,
  suggestedNames,
  tidyName,
  withSuggestedName,
} from "./names-entry";

const KNOWN = ["Romain", "Sarah", "Zoé", "Rosalie", "Jean-Marc", "Anne Lise"];

describe("names typed as one text", () => {
  it("are separated by commas, tidied and kept once, whatever their case or accents", () => {
    expect(namesOf("Romain,  sarah ,, Zoé, ROMAIN, zoe")).toEqual([
      "Romain",
      "sarah",
      "Zoé",
    ]);
    expect(namesOf("  Anne   Lise ")).toEqual(["Anne Lise"]);
    expect(namesOf("")).toEqual([]);
    expect(namesOf(" , ")).toEqual([]);
  });

  it("fold to a form without case, accents or extra spaces", () => {
    expect(foldName("  Zoé ")).toBe("zoe");
    expect(foldName("ÉLODIE")).toBe(foldName("elodie"));
    expect(foldName("Anne   Lise")).toBe("anne lise");
    expect(tidyName("  Anne   Lise ")).toBe("Anne Lise");
  });

  it("know the name being typed: what follows the last comma", () => {
    expect(nameBeingTyped("Romain, sa")).toBe("sa");
    expect(nameBeingTyped("Romain, ")).toBe("");
    expect(nameBeingTyped("ro")).toBe("ro");
    expect(nameBeingTyped("")).toBe("");
  });
});

describe("suggested names", () => {
  it("start like the name being typed, without case or accents", () => {
    expect(suggestedNames("ro", KNOWN)).toEqual(["Romain", "Rosalie"]);
    expect(suggestedNames("ZO", KNOWN)).toEqual(["Zoé"]);
    expect(suggestedNames("Romain, zoe", ["Zoé", "Zoélie"])).toEqual([
      "Zoélie",
    ]);
  });

  it("also match the start of a later word of a name", () => {
    expect(suggestedNames("marc", KNOWN)).toEqual(["Jean-Marc"]);
    expect(suggestedNames("li", KNOWN)).toEqual(["Anne Lise"]);
  });

  it("leave out the names already in the field and a name typed in full", () => {
    expect(suggestedNames("romain, ro", KNOWN)).toEqual(["Rosalie"]);
    expect(suggestedNames("sarah", KNOWN)).toEqual([]);
    expect(suggestedNames("Romain, Sarah", KNOWN)).toEqual([]);
  });

  it("are every known name not yet in the field while a new name is awaited, six at most", () => {
    expect(suggestedNames("", KNOWN)).toEqual(KNOWN);
    expect(suggestedNames("Romain, ", KNOWN)).toEqual([
      "Sarah",
      "Zoé",
      "Rosalie",
      "Jean-Marc",
      "Anne Lise",
    ]);
    expect(suggestedNames("", [...KNOWN, "Paul", "Lea"])).toHaveLength(6);
    expect(suggestedNames("x", KNOWN)).toEqual([]);
  });

  it("replace the name being typed and keep the names before it", () => {
    expect(withSuggestedName("Romain, sa", "Sarah")).toBe("Romain, Sarah");
    expect(withSuggestedName("ro", "Romain")).toBe("Romain");
    expect(withSuggestedName("Romain,Zoé,  ", "Sarah")).toBe(
      "Romain,Zoé, Sarah",
    );
  });
});

function Field(
  props: Partial<NamesFieldProps> & { start?: string },
): ReactElement {
  const { start = "", onChange, ...rest } = props;
  const [value, setValue] = useState(start);
  return (
    <NamesField
      label="People"
      known={KNOWN}
      {...rest}
      value={value}
      onChange={(text, completedNames) => {
        setValue(text);
        onChange?.(text, completedNames);
      }}
    />
  );
}

function input(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("combobox", { name: "People" });
}

function options(): (string | null)[] {
  return screen.queryAllByRole("option").map((option) => option.textContent);
}

function typeText(text: string): void {
  fireEvent.focus(input());
  fireEvent.change(input(), { target: { value: text } });
}

describe("NamesField", () => {
  it("is a labelled text entry whose names are plain text", () => {
    render(<Field start="Romain, Sarah" placeholder="Names" />);

    expect(screen.getByText("People").tagName).toBe("LABEL");
    expect(input()).toHaveValue("Romain, Sarah");
    expect(input()).toHaveAttribute("type", "text");
    expect(input()).toHaveAttribute("placeholder", "Names");
    expect(input()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("offers the known names for the name being typed", () => {
    render(<Field start="Sarah" />);

    typeText("Sarah, ro");

    expect(options()).toEqual(["Romain", "Rosalie"]);
    expect(input()).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("listbox", { name: "People suggestions" }),
    ).toBeVisible();
  });

  it("offers nothing once the list is left or nothing matches", () => {
    render(<Field />);

    typeText("ro");
    fireEvent.blur(input());
    expect(options()).toEqual([]);

    typeText("xy");
    expect(options()).toEqual([]);
    expect(input()).toHaveAttribute("aria-expanded", "false");
  });

  it("accepts a suggestion with a click and keeps the names before it", () => {
    const onChange = vi.fn();
    render(<Field onChange={onChange} />);

    typeText("Sarah, ro");
    fireEvent.click(screen.getByRole("option", { name: "Rosalie" }));

    expect(input()).toHaveValue("Sarah, Rosalie");
    expect(onChange).toHaveBeenLastCalledWith(
      "Sarah, Rosalie",
      "Sarah, Rosalie",
    );
    expect(options()).toEqual([]);
  });

  it("moves through the suggestions with the arrows and accepts with Enter", () => {
    render(<Field />);
    typeText("ro");

    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: "Romain" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(input()).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Romain" }).id,
    );
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(screen.getByRole("option", { name: "Rosalie" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    fireEvent.keyDown(input(), { key: "Enter" });

    expect(input()).toHaveValue("Rosalie");
  });

  it("accepts the chosen suggestion with Tab", () => {
    render(<Field />);
    typeText("Romain, z");

    fireEvent.keyDown(input(), { key: "ArrowDown" });
    fireEvent.keyDown(input(), { key: "Tab" });

    expect(input()).toHaveValue("Romain, Zoé");
  });

  it("leaves Enter and Tab alone while no suggestion is chosen", () => {
    const onOuterKey = vi.fn();
    render(
      <div onKeyDown={onOuterKey}>
        <Field />
      </div>,
    );
    typeText("ro");

    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.keyDown(input(), { key: "Tab" });

    expect(input()).toHaveValue("ro");
    expect(onOuterKey).toHaveBeenCalledTimes(2);
  });

  it("closes the suggestions with Escape without letting the key out, then lets it out", () => {
    const onOuterKey = vi.fn();
    render(
      <div onKeyDown={onOuterKey}>
        <Field />
      </div>,
    );
    typeText("ro");

    fireEvent.keyDown(input(), { key: "Escape" });
    expect(options()).toEqual([]);
    expect(onOuterKey).not.toHaveBeenCalled();
    expect(input()).toHaveValue("ro");

    fireEvent.keyDown(input(), { key: "Escape" });
    expect(onOuterKey).toHaveBeenCalledOnce();
  });

  it("opens the suggestions again with the arrow down", () => {
    render(<Field />);
    typeText("ro");
    fireEvent.keyDown(input(), { key: "Escape" });

    fireEvent.keyDown(input(), { key: "ArrowDown" });

    expect(options()).toEqual(["Romain", "Rosalie"]);
  });

  it("shows a hint, or an error that marks the field", () => {
    const { unmount } = render(<Field hint="Optional" />);
    expect(input()).toHaveAccessibleDescription("Optional");
    expect(input()).toBeValid();
    unmount();

    render(<Field error="At most 12 people" />);
    expect(input()).toBeInvalid();
    expect(screen.getByRole("alert")).toHaveTextContent("At most 12 people");
  });

  it("offers every known name on focus while the field is empty", () => {
    render(<Field />);

    fireEvent.focus(input());

    expect(
      within(screen.getByRole("listbox")).getAllByRole("option"),
    ).toHaveLength(6);
  });
});

describe("the names a NamesField gives as complete", () => {
  function completions(onChange: ReturnType<typeof vi.fn>): unknown[] {
    return onChange.mock.calls
      .map(([, completedNames]) => completedNames as unknown)
      .filter((completedNames) => completedNames !== undefined);
  }

  it("says nothing is complete while a name is being typed", () => {
    const onChange = vi.fn();
    render(<Field onChange={onChange} />);

    typeText("É");
    typeText("Él");
    typeText("Élo");

    expect(onChange).toHaveBeenCalledTimes(3);
    expect(completions(onChange)).toEqual([]);
  });

  it("completes the names before a comma when the comma is typed", () => {
    const onChange = vi.fn();
    render(<Field start="Clara" onChange={onChange} />);

    typeText("Clara,");
    typeText("Clara, Sa");

    expect(completions(onChange)).toEqual(["Clara,"]);
  });

  it("leaves a name that was complete alone while it is retyped", () => {
    const onChange = vi.fn();
    render(<Field start="Clara, Sarah" onChange={onChange} />);

    typeText("Clara, Sara");
    typeText("Clara, Sar");

    expect(completions(onChange)).toEqual([]);
  });

  it("completes every name at Enter, at Tab and when the field loses focus", () => {
    const onChange = vi.fn();
    render(<Field onChange={onChange} />);
    typeText("Clara, Élodie");
    fireEvent.keyDown(input(), { key: "Escape" });
    onChange.mockClear();

    fireEvent.keyDown(input(), { key: "Enter" });
    expect(completions(onChange)).toEqual(["Clara, Élodie"]);

    fireEvent.keyDown(input(), { key: "Tab" });
    expect(completions(onChange)).toEqual(["Clara, Élodie", "Clara, Élodie"]);

    fireEvent.blur(input());
    expect(completions(onChange)).toHaveLength(3);
    expect(input()).toHaveValue("Clara, Élodie");
  });

  it("completes the names with an accepted suggestion", () => {
    const onChange = vi.fn();
    render(<Field onChange={onChange} />);
    typeText("Romain, sa");
    onChange.mockClear();

    fireEvent.click(screen.getByRole("option", { name: "Sarah" }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(
      "Romain, Sarah",
      "Romain, Sarah",
    );
  });

  it("tells a completed name from a typed one", () => {
    expect(completesAName("Clara", "Clara,")).toBe(true);
    expect(completesAName("Clara, Sa", "Clara, Sar")).toBe(false);
    expect(completesAName("Clara, Sarah", "Clara")).toBe(false);
    expect(completedPart("Clara, Sarah, Él")).toBe("Clara, Sarah,");
    expect(completedPart("Él")).toBe("");
  });
});
