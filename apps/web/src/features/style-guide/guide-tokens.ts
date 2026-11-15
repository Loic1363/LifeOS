import {
  lightTheme,
  toCustomProperties,
  type CustomPropertyName,
} from "../../style";

export interface GuideToken {
  readonly name: CustomPropertyName;
  readonly value: string;
}

const isCustomPropertyName = (name: string): name is CustomPropertyName =>
  name.startsWith("--");

export const guideTokens: readonly GuideToken[] = Object.entries(
  toCustomProperties(lightTheme),
).flatMap(([name, value]) =>
  isCustomPropertyName(name) ? [{ name, value }] : [],
);

export function tokensStartingWith(
  ...prefixes: readonly CustomPropertyName[]
): readonly GuideToken[] {
  return guideTokens.filter((token) =>
    prefixes.some((prefix) => token.name.startsWith(prefix)),
  );
}

export const cssVariable = (name: CustomPropertyName): string => `var(${name})`;
