import { useMemo } from "react";
import type { UserMenuChooser } from "../../ui";
import { useStyleChoice } from "./StyleChoiceProvider";
import { StylePreview } from "./StylePreview";
import { useThemeChoice } from "./ThemeChoiceProvider";
import { ThemePreview } from "./ThemePreview";

export interface AppearanceChoosers {
  readonly theme: UserMenuChooser;
  readonly style: UserMenuChooser;
}

export const THEME_CHOOSER_LABEL = "Theme";
export const STYLE_CHOOSER_LABEL = "Style";

export function useAppearanceChoosers(): AppearanceChoosers {
  const themeChoice = useThemeChoice();
  const styleChoice = useStyleChoice();
  return useMemo(
    () => ({
      theme: {
        key: "theme",
        label: THEME_CHOOSER_LABEL,
        value: themeChoice.theme.id,
        options: themeChoice.themes.map((theme) => ({
          id: theme.id,
          label: theme.label,
          preview: <ThemePreview theme={theme} />,
        })),
        onChoose: themeChoice.choose,
      },
      style: {
        key: "style",
        label: STYLE_CHOOSER_LABEL,
        value: styleChoice.interfaceStyle.id,
        options: styleChoice.styles.map((interfaceStyle) => ({
          id: interfaceStyle.id,
          label: interfaceStyle.label,
          preview: <StylePreview styleId={interfaceStyle.id} />,
        })),
        onChoose: styleChoice.choose,
      },
    }),
    [themeChoice, styleChoice],
  );
}
