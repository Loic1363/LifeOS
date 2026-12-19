import { useMemo } from "react";
import type { Theme } from "../../style";
import { useWording, type UserMenuChooser } from "../../ui";
import { useStyleChoice } from "./StyleChoiceProvider";
import { StylePreview } from "./StylePreview";
import { useThemeChoice } from "./ThemeChoiceProvider";
import { ThemePreview } from "./ThemePreview";

export interface AppearanceChoosers {
  readonly theme: UserMenuChooser;
  readonly style: UserMenuChooser;
}

export function themeName(
  theme: Pick<Theme, "id" | "label">,
  names: Readonly<Record<string, string>>,
): string {
  return names[theme.id] ?? theme.label;
}

export function useAppearanceChoosers(): AppearanceChoosers {
  const words = useWording().messages.settings.appearance;
  const themeChoice = useThemeChoice();
  const styleChoice = useStyleChoice();
  return useMemo(
    () => ({
      theme: {
        key: "theme",
        label: words.theme,
        value: themeChoice.theme.id,
        options: themeChoice.themes.map((theme) => ({
          id: theme.id,
          label: themeName(theme, words.themeNames),
          preview: <ThemePreview theme={theme} />,
        })),
        onChoose: themeChoice.choose,
      },
      style: {
        key: "style",
        label: words.style,
        value: styleChoice.interfaceStyle.id,
        options: styleChoice.styles.map((interfaceStyle) => ({
          id: interfaceStyle.id,
          label: interfaceStyle.label,
          preview: <StylePreview styleId={interfaceStyle.id} />,
        })),
        onChoose: styleChoice.choose,
      },
    }),
    [themeChoice, styleChoice, words],
  );
}
