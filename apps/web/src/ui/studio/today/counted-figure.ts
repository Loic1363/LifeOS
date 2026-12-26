import type { LanguageTools } from "../../../language";

export interface CountedFigure {
  readonly before: string;
  readonly value: number;
  readonly decimals: number;
  readonly grouped: boolean;
  readonly after: string;
}

const GROUP_SIGNS = [",", " ", "\u00a0", "\u202f"];

function escaped(sign: string): string {
  return sign.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function countedFigureOf(
  text: string,
  tools: Pick<LanguageTools, "decimalSign">,
): CountedFigure | null {
  const groups = GROUP_SIGNS.filter((sign) => sign !== tools.decimalSign)
    .map(escaped)
    .join("");
  const decimal = escaped(tools.decimalSign);
  const pattern = new RegExp(`\\d(?:[\\d${groups}]*\\d)?(?:${decimal}\\d+)?`);
  const found = pattern.exec(text);
  if (found === null) {
    return null;
  }
  const [figure] = found;
  const [whole = "", fraction = ""] = figure.split(tools.decimalSign);
  const digits = whole.replace(new RegExp(`[${groups}]`, "g"), "");
  return {
    before: text.slice(0, found.index),
    value: Number(`${digits}.${fraction || "0"}`),
    decimals: fraction.length,
    grouped: digits.length !== whole.length,
    after: text.slice(found.index + figure.length),
  };
}

export function countedTextAt(
  figure: CountedFigure,
  share: number,
  tools: Pick<LanguageTools, "shaped">,
): string {
  const scale = 10 ** figure.decimals;
  const value = Math.round(figure.value * Math.min(1, share) * scale) / scale;
  return `${figure.before}${tools.shaped(value, figure.decimals, figure.grouped)}${figure.after}`;
}
