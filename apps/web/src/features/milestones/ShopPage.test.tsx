import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { COINS } from "../../../test/reward-fixtures";
import { createDataClient, DataProvider } from "../../data";
import { ShopPage } from "./ShopPage";
import { coinEntryRow, signedAmount } from "./shop-view";

let api: FakeApi;

function renderPage(): void {
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <ShopPage />
    </DataProvider>,
  );
}

beforeEach(() => {
  api = new FakeApi("2026-11-11");
  api.coins = COINS;
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ShopPage", () => {
  it("shows the balance", async () => {
    renderPage();
    const balance = await screen.findByRole("region", { name: "Balance" });

    expect(within(balance).getByText("130 coins")).toBeInTheDocument();
  });

  it("lists the coin history, the newest first, with date, label and amount", async () => {
    renderPage();
    const history = await screen.findByRole("region", { name: "Coin history" });

    expect(within(history).getByText("6 entries")).toBeInTheDocument();
    expect(
      within(history)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "11 Nov 2026All daily missions+25",
      "11 Nov 2026Weight logged+10",
      "8 Nov 2026Nights of 7 h or more, 7 nights+10",
      "12 Oct 2026Distance run, 100 km+25",
      "20 Sep 2026Under 100 kg+50",
      "2 May 2026Distance run, 25 km+10",
    ]);
  });

  it("says that the shop is coming, with nothing to buy", async () => {
    renderPage();
    const soon = await screen.findByRole("region", { name: "Coming soon" });

    expect(
      within(soon).getByText(
        "Items for the character will be sold here. Nothing can be bought yet.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /buy/i })).toBeNull();
    expect(within(soon).queryByRole("button")).toBeNull();
  });

  it("says so when no coin was earned yet", async () => {
    api.coins = { balance: 0, entries: [] };
    renderPage();

    expect(await screen.findByText("0 coins")).toBeInTheDocument();
    expect(screen.getByText("No coin earned yet")).toBeInTheDocument();
    expect(screen.getByText("0 entries")).toBeInTheDocument();
  });

  it("offers to retry when the coins cannot be loaded", async () => {
    api.coinsUnavailable = true;
    renderPage();

    expect(
      await screen.findByText("Couldn't load the coins"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Balance" })).toBeNull();
  });
});

describe("a row of the coin history", () => {
  it("signs a gain and a later spend", () => {
    expect(signedAmount(25)).toBe("+25");
    expect(signedAmount(1200)).toBe("+1,200");
    expect(signedAmount(-300)).toBe("−300");
  });

  it("writes the date in full", () => {
    expect(
      coinEntryRow({
        id: 3,
        date: "2026-10-12",
        amount: 25,
        kind: "achievement-tier",
        label: "Distance run, 100 km",
      }),
    ).toEqual({
      id: 3,
      date: "12 Oct 2026",
      label: "Distance run, 100 km",
      amount: "+25",
    });
  });
});
