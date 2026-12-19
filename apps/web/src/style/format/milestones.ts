import { ENGLISH, type FormatContext } from "./format-context";

export function formatCapitalized(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function milestoneFormats({
  tools,
  words,
}: Pick<FormatContext, "tools" | "words">) {
  function formatWholeNumber(value: number): string {
    return tools.grouped(Math.round(value));
  }

  function formatXp(xp: number): string {
    return `${formatWholeNumber(xp)}${tools.unitSpace}XP`;
  }

  function formatXpOfLevel(xpIntoLevel: number, levelCost: number): string {
    return `${formatWholeNumber(xpIntoLevel)} / ${formatXp(levelCost)}`;
  }

  function formatXpGain(xp: number): string {
    return `+${formatXp(xp)}`;
  }

  function formatCountOf(count: number, total: number): string {
    return words.milestones.countOf(
      formatWholeNumber(count),
      formatWholeNumber(total),
    );
  }

  function formatCoins(coins: number): string {
    return `${formatWholeNumber(coins)} ${tools.nounFor(Math.round(coins), words.nouns.coin)}`;
  }

  function formatCoinsGain(coins: number): string {
    return `+${formatWholeNumber(coins)}`;
  }

  return {
    formatWholeNumber,
    formatXp,
    formatXpOfLevel,
    formatXpGain,
    formatCountOf,
    formatCoins,
    formatCoinsGain,
  };
}

export const {
  formatWholeNumber,
  formatXp,
  formatXpOfLevel,
  formatXpGain,
  formatCountOf,
  formatCoins,
  formatCoinsGain,
} = milestoneFormats(ENGLISH);
