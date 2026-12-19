const NON_BREAKING_SPACE = "\u00a0";
const NARROW_NON_BREAKING_SPACE = "\u202f";

const BEFORE_COLON_OR_QUOTE = / (?=[:»%])/g;
const BEFORE_HIGH_PUNCTUATION = / (?=[;!?])/g;
const AFTER_OPENING_QUOTE = /« /g;
const BEFORE_UNIT =
  /(?<=\d) (?=(?:kg|km|m|h|min|s|L|cl|bpm|kcal)(?![\p{L}\d]))/gu;

export function withFrenchSpaces(text: string): string {
  return text
    .replace(BEFORE_COLON_OR_QUOTE, NON_BREAKING_SPACE)
    .replace(BEFORE_HIGH_PUNCTUATION, NARROW_NON_BREAKING_SPACE)
    .replace(AFTER_OPENING_QUOTE, `«${NON_BREAKING_SPACE}`)
    .replace(BEFORE_UNIT, NON_BREAKING_SPACE);
}

function typesetValue(value: unknown): unknown {
  if (typeof value === "string") {
    return withFrenchSpaces(value);
  }
  if (typeof value === "function") {
    return (...values: unknown[]): unknown =>
      typesetValue((value as (...given: unknown[]) => unknown)(...values));
  }
  if (Array.isArray(value)) {
    return value.map(typesetValue);
  }
  return typeof value === "object" && value !== null
    ? Object.fromEntries(
        Object.entries(value).map(([key, each]) => [key, typesetValue(each)]),
      )
    : value;
}

export function typeset<Catalogue extends object>(
  catalogue: Catalogue,
): Catalogue {
  return typesetValue(catalogue) as Catalogue;
}
