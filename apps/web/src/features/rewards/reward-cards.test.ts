import { describe, expect, it } from "vitest";
import {
  BADGE_GAIN,
  BONUS_GAIN,
  HISTORY_GAINS,
  MISSION_GAIN,
  NO_GAINS,
} from "../../../test/reward-fixtures";
import {
  COUNTED_AT,
  FINISHED_AT,
  REVEALED_AT,
  SETTLED_MOMENT,
  chestMomentAt,
} from "./chest-timeline";
import {
  HISTORY_CARD_KEY,
  balanceBefore,
  balanceText,
  cardOverline,
  cardTitle,
  cardsOf,
  cardsToAdd,
  coinsGainText,
  countedCoins,
  positionText,
  shownRequestOf,
} from "./reward-cards";

const PENDING = {
  balance: 4045,
  history: { badges: 139, coins: 3960 },
  gains: [BADGE_GAIN, MISSION_GAIN, BONUS_GAIN],
};

const CARDS = cardsOf(PENDING);

describe("the chest timeline", () => {
  it("stays closed, then opens frame by frame", () => {
    expect(chestMomentAt(0).frame).toBe(0);
    expect(chestMomentAt(249).frame).toBe(0);
    expect(
      [250, 360, 470, 580].map((time) => chestMomentAt(time).frame),
    ).toEqual([1, 2, 3, 4]);
    expect(chestMomentAt(5000).frame).toBe(4);
  });

  it("reveals the card once the chest is open, then counts the coins", () => {
    expect(REVEALED_AT).toBe(690);
    expect(chestMomentAt(689)).toMatchObject({ revealed: false, counted: 0 });
    expect(chestMomentAt(690)).toMatchObject({ revealed: true, counted: 0 });
    expect(chestMomentAt(1040).counted).toBeCloseTo(0.5, 6);
    expect(chestMomentAt(COUNTED_AT).counted).toBe(1);
  });

  it("is finished in under two and a half seconds", () => {
    expect(FINISHED_AT).toBe(2190);
    expect(FINISHED_AT).toBeLessThan(2500);
    expect(chestMomentAt(FINISHED_AT - 1).finished).toBe(false);
    expect(chestMomentAt(FINISHED_AT)).toEqual(SETTLED_MOMENT);
  });
});

describe("the reward cards", () => {
  it("puts the summary of the history first, then one card per gain", () => {
    expect(CARDS.map((card) => [card.key, card.kind, card.coins])).toEqual([
      [HISTORY_CARD_KEY, "history", 3960],
      ["gain-7", "gain", 50],
      ["gain-8", "gain", 10],
      ["gain-9", "gain", 25],
    ]);
    expect(cardsOf(NO_GAINS)).toEqual([]);
    expect(cardsOf(HISTORY_GAINS)).toHaveLength(1);
  });

  it("queues a card once", () => {
    const queued = new Set(["gain-7", HISTORY_CARD_KEY]);

    expect(cardsToAdd(CARDS, queued).map((card) => card.key)).toEqual([
      "gain-8",
      "gain-9",
    ]);
    expect(cardsToAdd(CARDS, new Set(CARDS.map((card) => card.key)))).toEqual(
      [],
    );
  });

  it("names what was shown: the gains by number, the history as a whole", () => {
    expect(shownRequestOf(CARDS)).toEqual({ ids: [7, 8, 9], history: true });
    expect(shownRequestOf(CARDS.slice(2))).toEqual({
      ids: [8, 9],
      history: false,
    });
    expect(shownRequestOf([])).toEqual({ ids: [], history: false });
  });

  it("counts the balance up, card after card, to the balance of the ledger", () => {
    expect(
      CARDS.map((_card, position) => balanceBefore(CARDS, position, 4045)),
    ).toEqual([0, 3960, 4010, 4020]);
  });

  it("counts the coins of a card from nothing to its amount", () => {
    expect(countedCoins(50, 0)).toBe(0);
    expect(countedCoins(50, 0.5)).toBe(25);
    expect(countedCoins(50, 1)).toBe(50);
    expect(countedCoins(50, 3)).toBe(50);
  });

  it("words the history as one sentence", () => {
    const [history] = CARDS;

    expect(history === undefined ? null : cardTitle(history)).toBe(
      "From your history: 139 badges, 3,960 coins",
    );
    expect(history === undefined ? "" : cardOverline(history)).toBeNull();
    expect(
      cardsOf({ ...NO_GAINS, history: { badges: 1, coins: 1 } }).map(cardTitle),
    ).toEqual(["From your history: 1 badge, 1 coin"]);
  });

  it("words a badge, a mission and a bonus", () => {
    expect(
      CARDS.slice(1).map((card) => [cardOverline(card), cardTitle(card)]),
    ).toEqual([
      ["Gold badge unlocked", "Distance run, 300 km"],
      ["Daily mission complete", "30 push-ups"],
      ["Bonus", "All daily missions"],
    ]);
    expect(
      cardsOf({
        ...NO_GAINS,
        gains: [
          { ...BADGE_GAIN, badge: null, category: null },
          { ...MISSION_GAIN, period: "week" },
          { ...MISSION_GAIN, id: 12, period: null },
        ],
      }).map(cardOverline),
    ).toEqual([
      "Badge unlocked",
      "Weekly mission complete",
      "Mission complete",
    ]);
  });

  it("words the coins, the balance and the place in the queue", () => {
    expect(coinsGainText(25)).toBe("+25 coins");
    expect(coinsGainText(1)).toBe("+1 coin");
    expect(balanceText(3985)).toBe("Balance 3,985");
    expect(positionText(1, 4)).toBe("2 of 4");
    expect(positionText(0, 1)).toBeNull();
  });
});
