import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import {
  InterfaceStyleProvider,
  defineOverridable,
  overrideOf,
  useInterfaceStyleId,
  useIsOverridden,
  type StyleOverrides,
} from "./InterfaceStyleProvider";

interface GreetingProps {
  name: string;
}

function ClassicGreeting({ name }: GreetingProps): ReactElement {
  return <p>Classic greeting for {name}</p>;
}

function SourceGreeting({ name }: GreetingProps): ReactElement {
  return <p>Source greeting for {name}</p>;
}

function ClassicFooter(): ReactElement {
  return <p>Classic footer</p>;
}

const Greeting = defineOverridable("greeting", ClassicGreeting);
const Footer = defineOverridable("footer", ClassicFooter);

function StudioFooter(): ReactElement {
  return <p>Studio footer</p>;
}

const BASED_OVERRIDES: StyleOverrides = {
  source: [overrideOf(Greeting, SourceGreeting)],
  studio: [overrideOf(Footer, StudioFooter)],
};

function Overridden(): ReactElement {
  return (
    <p>
      greeting {String(useIsOverridden(Greeting))}, footer{" "}
      {String(useIsOverridden(Footer))}
    </p>
  );
}

const OVERRIDES: StyleOverrides = {
  source: [overrideOf(Greeting, SourceGreeting)],
};

function StyleName(): ReactElement {
  return <p>style {useInterfaceStyleId()}</p>;
}

function Page(): ReactElement {
  return (
    <>
      <StyleName />
      <Greeting name="Loïc" />
      <Footer />
    </>
  );
}

describe("an overridable component", () => {
  it("is the Classic version outside any style", () => {
    render(<Page />);

    expect(screen.getByText("style classic")).toBeInTheDocument();
    expect(screen.getByText("Classic greeting for Loïc")).toBeInTheDocument();
  });

  it("is the override of the active style, with the same props", () => {
    render(
      <InterfaceStyleProvider styleId="source" overrides={OVERRIDES}>
        <Page />
      </InterfaceStyleProvider>,
    );

    expect(screen.getByText("style source")).toBeInTheDocument();
    expect(screen.getByText("Source greeting for Loïc")).toBeInTheDocument();
    expect(screen.queryByText(/Classic greeting/)).toBeNull();
  });

  it("falls back to Classic for every component the style does not override", () => {
    render(
      <InterfaceStyleProvider styleId="source" overrides={OVERRIDES}>
        <Page />
      </InterfaceStyleProvider>,
    );

    expect(screen.getByText("Classic footer")).toBeInTheDocument();
  });

  it("falls back to Classic under Classic and under a style without overrides", () => {
    const { rerender } = render(
      <InterfaceStyleProvider styleId="classic" overrides={OVERRIDES}>
        <Page />
      </InterfaceStyleProvider>,
    );
    expect(screen.getByText("Classic greeting for Loïc")).toBeInTheDocument();

    rerender(
      <InterfaceStyleProvider styleId="unknown-style" overrides={OVERRIDES}>
        <Page />
      </InterfaceStyleProvider>,
    );
    expect(screen.getByText("Classic greeting for Loïc")).toBeInTheDocument();
  });

  it("falls back to the style it is based on, then to Classic", () => {
    const { rerender } = render(
      <InterfaceStyleProvider
        styleId="studio"
        basedOn="source"
        overrides={BASED_OVERRIDES}
      >
        <Page />
        <Overridden />
      </InterfaceStyleProvider>,
    );
    expect(screen.getByText("style studio")).toBeInTheDocument();
    expect(screen.getByText("Source greeting for Loïc")).toBeInTheDocument();
    expect(screen.getByText("Studio footer")).toBeInTheDocument();
    expect(screen.getByText("greeting true, footer true")).toBeInTheDocument();

    rerender(
      <InterfaceStyleProvider styleId="source" overrides={BASED_OVERRIDES}>
        <Page />
        <Overridden />
      </InterfaceStyleProvider>,
    );
    expect(screen.getByText("Classic footer")).toBeInTheDocument();
    expect(screen.getByText("greeting true, footer false")).toBeInTheDocument();
  });

  it("keeps its Classic version and its slot name", () => {
    expect(Greeting.Classic).toBe(ClassicGreeting);
    expect(Greeting.slotName).toBe("greeting");
  });
});
