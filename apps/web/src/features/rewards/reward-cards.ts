import type { Gain, GainsResponse, GainsShownRequest } from "@lifeos/contracts";
import { formatCapitalized, formatCoins, formatWholeNumber } from "../../style";

export type RewardCard =
  | {
      readonly key: string;
      readonly kind: "history";
      readonly badges: number;
      readonly coins: number;
    }
  | {
      readonly key: string;
      readonly kind: "gain";
      readonly gain: Gain;
      readonly coins: number;
    };

export const HISTORY_CARD_KEY = "history";
export const CHEST_SCALE = 6;
export const NARROW_CHEST_SCALE = 4;
export const REWARD_BADGE_SCALE = 4;
export const NARROW_REWARD_BADGE_SCALE = 3;
export const COIN_SCALE = 2;

const PERIOD_WORDS = { day: "Daily", week: "Weekly" } as const;

export function gainCardKey(gainId: number): string {
  return `gain-${String(gainId)}`;
}

export function cardsOf(gains: GainsResponse): readonly RewardCard[] {
  const history: readonly RewardCard[] =
    gains.history === null
      ? []
      : [{ key: HISTORY_CARD_KEY, kind: "history", ...gains.history }];
  return [
    ...history,
    ...gains.gains.map((gain): RewardCard => ({
      key: gainCardKey(gain.id),
      kind: "gain",
      gain,
      coins: gain.coins,
    })),
  ];
}

export function cardsToAdd(
  incoming: readonly RewardCard[],
  queued: ReadonlySet<string>,
): readonly RewardCard[] {
  return incoming.filter((card) => !queued.has(card.key));
}

export function shownRequestOf(
  cards: readonly RewardCard[],
): GainsShownRequest {
  return {
    ids: cards.flatMap((card) => (card.kind === "gain" ? [card.gain.id] : [])),
    history: cards.some((card) => card.kind === "history"),
  };
}

export function balanceBefore(
  queue: readonly RewardCard[],
  position: number,
  balance: number,
): number {
  return queue
    .slice(position)
    .reduce((remaining, card) => remaining - card.coins, balance);
}

export function countedCoins(coins: number, counted: number): number {
  return Math.round(coins * Math.min(1, Math.max(0, counted)));
}

function plural(count: number, word: string): string {
  return `${formatWholeNumber(count)} ${word}${count === 1 ? "" : "s"}`;
}

export function cardOverline(card: RewardCard): string | null {
  if (card.kind === "history") {
    return null;
  }
  const { gain } = card;
  switch (gain.kind) {
    case "achievement-tier":
      return gain.badge === null
        ? "Badge unlocked"
        : `${formatCapitalized(gain.badge.tier)} badge unlocked`;
    case "mission":
      return gain.period === null
        ? "Mission complete"
        : `${PERIOD_WORDS[gain.period]} mission complete`;
    case "mission-bonus":
      return "Bonus";
    case "plan-occurrence":
      return "Routine kept";
    case "plan-period":
      return "Goal reached";
  }
}

export function cardTitle(card: RewardCard): string {
  return card.kind === "history"
    ? `From your history: ${plural(card.badges, "badge")}, ${formatCoins(card.coins)}`
    : card.gain.label;
}

export function coinsGainText(coins: number): string {
  return `+${formatCoins(coins)}`;
}

export function balanceText(balance: number): string {
  return `Balance ${formatWholeNumber(balance)}`;
}

export function positionText(position: number, total: number): string | null {
  return total > 1 ? `${String(position + 1)} of ${String(total)}` : null;
}
