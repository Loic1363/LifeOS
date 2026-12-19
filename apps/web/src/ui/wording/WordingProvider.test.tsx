import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { EnglishScope, useWording, WordingProvider } from "./WordingProvider";

function Sample(): ReactElement {
  const { language, messages, formats } = useWording();
  return (
    <p data-language={language}>
      {`${messages.formats.date.today}, ${formats.formatWeight(81.5)}`}
    </p>
  );
}

describe("WordingProvider", () => {
  it("speaks English outside any provider", () => {
    render(<Sample />);

    expect(screen.getByText("Today, 81.5 kg")).toHaveAttribute(
      "data-language",
      "en",
    );
  });

  it("gives the messages and the formats of its language", () => {
    render(
      <WordingProvider language="fr">
        <Sample />
      </WordingProvider>,
    );

    expect(screen.getByText("Aujourd’hui, 81,5 kg")).toHaveAttribute(
      "data-language",
      "fr",
    );
  });
});

describe("EnglishScope", () => {
  it("keeps a screen in English inside a French interface, and says so to the browser", () => {
    render(
      <WordingProvider language="fr">
        <EnglishScope>
          <Sample />
        </EnglishScope>
      </WordingProvider>,
    );

    expect(screen.getByText("Today, 81.5 kg").parentElement).toHaveAttribute(
      "lang",
      "en",
    );
  });

  it("adds nothing to the page of an English interface", () => {
    const { container } = render(
      <EnglishScope>
        <Sample />
      </EnglishScope>,
    );

    expect(container.querySelector("[lang]")).toBeNull();
  });
});
