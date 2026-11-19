import { useMemo } from "react";
import {
  toCustomProperties,
  type CustomPropertyName,
  type Theme,
} from "../../style";
import { useTheme } from "../../ui";

export interface GuideToken {
  readonly name: CustomPropertyName;
  readonly value: string;
}

export type GuideTokenLookup = (
  ...prefixes: readonly CustomPropertyName[]
) => readonly GuideToken[];

const isCustomPropertyName = (name: string): name is CustomPropertyName =>
  name.startsWith("--");

export function guideTokensOf(theme: Theme): readonly GuideToken[] {
  return Object.entries(toCustomProperties(theme)).flatMap(([name, value]) =>
    isCustomPropertyName(name) ? [{ name, value }] : [],
  );
}

export function useGuideTokens(): GuideTokenLookup {
  const theme = useTheme();
  return useMemo(() => {
    const tokens = guideTokensOf(theme);
    return (...prefixes) =>
      tokens.filter((token) =>
        prefixes.some((prefix) => token.name.startsWith(prefix)),
      );
  }, [theme]);
}

export const cssVariable = (name: CustomPropertyName): string => `var(${name})`;
