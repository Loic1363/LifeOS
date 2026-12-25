import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../test/fake-api";
import { emptySocial, filledSocial } from "../../test/social-fixtures";
import { renderStyled, STUDIO_TODAY } from "../../test/studio-fixtures";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../test/viewport";

let api: FakeApi;

const tab = (name: RegExp): HTMLElement => screen.getByRole("tab", { name });

async function opened(path = "/areas/social", language: "en" | "fr" = "en") {
  const router = renderStyled(api, path, { styleId: "studio", language });
  const main = await screen.findByRole("main");
  await screen.findByRole("tablist");
  await vi.waitFor(() => {
    expect(main).not.toHaveTextContent(/Loading…|Chargement/);
    expect(screen.getAllByRole("tab")[0]).not.toHaveTextContent("–");
  });
  return { main, router };
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-11-18T12:00:00+01:00"),
  });
  api = new FakeApi(STUDIO_TODAY);
  api.social = filledSocial(STUDIO_TODAY);
  api.install();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("Social in tabs", () => {
  it("has the title, the date and Log an outing in its header, then four tabs joined to a panel", async () => {
    const { main } = await opened();
    const header = main.querySelector("header");

    expect(header).toHaveTextContent(
      "SocialWednesday 18 November 2026Log an outing",
    );
    expect(screen.getAllByRole("tab").map((each) => each.textContent)).toEqual([
      "Outings 1 of 2 this week",
      "People 4 seen · 30 d",
      "Evenings 00:30 avg home · 30 d",
      "Score 214 of 300",
    ]);
    expect(tab(/^Outings/)).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      tab(/^Outings/).id,
    );
    for (const each of screen.getAllByRole("tab")) {
      expect(each).toHaveAttribute("data-accent", "social");
      expect(each.querySelector('[data-part="mini-bars"]')).not.toBeNull();
    }
  });

  it("opens a tab with the mouse and gives it its own address", async () => {
    const { router } = await opened();

    fireEvent.click(tab(/^People/));

    expect(router.state.location.search).toBe("?view=people");
    expect(
      await screen.findByRole("heading", { name: "Seen in 30 days" }),
    ).toBeInTheDocument();
    expect(tab(/^People/)).toHaveAttribute("aria-selected", "true");
  });

  it("moves between the tabs with the arrows, Home and End, and opens with Enter or Space", async () => {
    const { router } = await opened();

    tab(/^Outings/).focus();
    fireEvent.keyDown(tab(/^Outings/), { key: "ArrowRight" });
    expect(tab(/^People/)).toHaveFocus();
    fireEvent.keyDown(tab(/^People/), { key: "End" });
    expect(tab(/^Score/)).toHaveFocus();
    fireEvent.keyDown(tab(/^Score/), { key: " " });
    expect(router.state.location.search).toBe("?view=score");
    fireEvent.keyDown(tab(/^Score/), { key: "Home" });
    expect(tab(/^Outings/)).toHaveFocus();
  });

  it.each([
    [
      "/areas/social",
      ["This week", "Outings per week", "Latest outings"],
      /^Every day since/,
    ],
    [
      "/areas/social?view=people",
      [
        "Seen in 30 days",
        "Who you see most · 30 days",
        "Most seen · 30 days",
        "Not seen for a while",
      ],
      null,
    ],
    [
      "/areas/social?view=evenings",
      [
        "Average time home · 30 days",
        "Evening by evening · 3 weeks",
        "Sleep after an outing · 90 days",
        "When you go out · 12 weeks",
      ],
      null,
    ],
    ["/areas/social?view=score", ["Social pillar", "Points per week"], null],
  ])("shows every block of %s", async (path, headings, matrixTitle) => {
    await opened(path);
    const panel = screen.getByRole("tabpanel");

    for (const name of headings) {
      expect(within(panel).getByRole("heading", { name })).toBeInTheDocument();
    }
    if (matrixTitle !== null) {
      expect(
        within(panel).getByRole("heading", { name: matrixTitle }),
      ).toBeInTheDocument();
    }
  });

  it("keeps every block of a user without data, each with one short line", async () => {
    api.social = emptySocial(STUDIO_TODAY);

    await opened();
    expect(screen.getAllByText("No outing yet").length).toBeGreaterThan(0);
    fireEvent.click(tab(/^People/));
    expect(
      (await screen.findAllByText("Nobody named in 30 days")).length,
    ).toBeGreaterThan(0);
    fireEvent.click(tab(/^Evenings/));
    expect(
      await screen.findByText("Not enough nights yet"),
    ).toBeInTheDocument();
    expect(screen.getByText("No timed outing in 3 weeks")).toBeInTheDocument();
    fireEvent.click(tab(/^Score/));
    expect(await screen.findByText("No week scored yet")).toBeInTheDocument();
  });

  it("goes from Log an outing to Today, with the entry panel open on the outings of today", async () => {
    const { router } = await opened();

    fireEvent.click(screen.getByRole("button", { name: "Log an outing" }));

    expect(router.state.location.pathname).toBe("/");
    const panel = await screen.findByRole("dialog", { name: "Log day" });
    expect(
      await within(panel).findByRole("heading", { name: "Wed 18 Nov" }),
    ).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(
        document.activeElement?.closest('[data-section="outings"]'),
      ).not.toBeNull();
    });
  });

  it("speaks French when French is chosen", async () => {
    await opened("/areas/social", "fr");

    expect(screen.getAllByRole("tab").map((each) => each.textContent)).toEqual([
      "Sorties 1 sur 2 cette semaine",
      "Personnes 4 vues · 30 j",
      "Soirées 00:30 retour moy. · 30 j",
      "Score 214 sur 300",
    ]);
    expect(
      screen.getByRole("button", { name: "Noter une sortie" }),
    ).toBeInTheDocument();
  });

  it("keeps the tabs and the panel on a phone", async () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);

    await opened();

    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(screen.getByRole("tabpanel")).toBeInTheDocument();
  });
});

describe("Social in Atlas", () => {
  it("keeps the page of people seen and outings, without tabs", async () => {
    renderStyled(api, "/areas/social", { styleId: "atlas" });

    expect(
      await screen.findByRole("heading", {
        name: "People seen · last 30 days",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Outings · last 90 days" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });
});
