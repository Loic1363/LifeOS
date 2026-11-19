import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useSaveSettings, useSettings } from "../../data";
import {
  browserFirstPaintStorage,
  themeRegistry,
  writeFirstPaint,
  type FirstPaintStorage,
  type Theme,
  type ThemeRegistry,
} from "../../style";
import { ThemeProvider } from "../../ui";

export const THEME_SAVE_FAILED = "Couldn't save the theme. It was put back.";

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
  const stored = useSettings().data?.themeId;
  const save = useSaveSettings();
  const [chosenId, setChosenId] = useState(initialThemeId);
  const [reconciledWith, setReconciledWith] = useState<string | undefined>(
    undefined,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (stored !== undefined && stored !== reconciledWith && !saving) {
    setReconciledWith(stored);
    setChosenId(stored);
  }

  const theme = registry.resolve(chosenId);

  useEffect(() => {
    writeFirstPaint(storage ?? browserFirstPaintStorage(), theme);
  }, [storage, theme]);

  const choose = useCallback(
    (themeId: string): void => {
      const previous = chosenId;
      if (themeId === previous) {
        return;
      }
      setChosenId(themeId);
      setError(null);
      setSaving(true);
      save({ themeId })
        .then((saved) => {
          setReconciledWith(saved.themeId);
          setChosenId(saved.themeId);
        })
        .catch((failure: unknown) => {
          console.warn("The theme could not be saved", failure);
          setChosenId(previous);
          setError(THEME_SAVE_FAILED);
        })
        .finally(() => {
          setSaving(false);
        });
    },
    [chosenId, save],
  );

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
