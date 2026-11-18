const NUMBER_LOCALE = "en-US";

export function formatWholeNumber(value: number): string {
  return Math.round(value).toLocaleString(NUMBER_LOCALE);
}

export function formatXp(xp: number): string {
  return `${formatWholeNumber(xp)} XP`;
}

export function formatXpOfLevel(
  xpIntoLevel: number,
  levelCost: number,
): string {
  return `${formatWholeNumber(xpIntoLevel)} / ${formatXp(levelCost)}`;
}

export function formatXpGain(xp: number): string {
  return `+${formatXp(xp)}`;
}

export function formatCountOf(count: number, total: number): string {
  return `${formatWholeNumber(count)} of ${formatWholeNumber(total)}`;
}

export function formatCapitalized(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function formatCoins(coins: number): string {
  return `${formatWholeNumber(coins)} ${Math.round(coins) === 1 ? "coin" : "coins"}`;
}

export function formatCoinsGain(coins: number): string {
  return `+${formatWholeNumber(coins)}`;
}
