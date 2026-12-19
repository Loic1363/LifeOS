import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  browserFirstPaintStorage,
  themeRegistry,
  writeFirstPaint,
  type FirstPaintStorage,
  type Theme,
  type ThemeRegistry,
} from "../../style";
import { ThemeProvider, useWording } from "../../ui";
import { useSettingChoice } from "./use-setting-choice";

export interface ThemeChoice {
  readonly theme: Theme;
  readonly themes: readonly Theme[];
  readonly missingThemeId: string | null;
  readonly saving: boolean;
  readonly error: string | null;
  readonly choose: (themeId: string) => void;
}

const ThemeChoiceContext = createContext<ThemeChoice | null>(null);

export interface ThemeChoiceProviderProps {
  initialThemeId: string;
  registry?: ThemeRegistry;
  storage?: FirstPaintStorage;
  children: ReactNode;
}

export function ThemeChoiceProvider({
  initialThemeId,
  registry = themeRegistry,
  storage,
  children,
}: ThemeChoiceProviderProps): ReactElement {
  const { chosenId, saving, failed, choose } = useSettingChoice(
    "themeId",
    initialThemeId,
  );
  const { themeSaveFailed } = useWording().messages.settings.appearance;
  const error = failed ? themeSaveFailed : null;
  const theme = registry.resolve(chosenId);

  useEffect(() => {
    writeFirstPaint(storage ?? browserFirstPaintStorage(), theme);
  }, [storage, theme]);

  const choice = useMemo<ThemeChoice>(
    () => ({
      theme,
      themes: registry.themes,
      missingThemeId: registry.find(chosenId) === null ? chosenId : null,
      saving,
      error,
      choose,
    }),
    [theme, registry, chosenId, saving, error, choose],
  );

  return (
    <ThemeChoiceContext.Provider value={choice}>
      <ThemeProvider theme={theme} registry={registry}>
        {children}
      </ThemeProvider>
    </ThemeChoiceContext.Provider>
  );
}

export function useThemeChoice(): ThemeChoice {
  const choice = useContext(ThemeChoiceContext);
  if (choice === null) {
    throw new Error("The theme choice is only available inside its provider");
  }
  return choice;
}
