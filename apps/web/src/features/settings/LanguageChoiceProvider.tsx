import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  type ReactElement,
  type ReactNode,
} from "react";
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "../../language";
import {
  browserFirstPaintStorage,
  writeFirstLanguage,
  type FirstPaintStorage,
} from "../../style";
import { WordingProvider } from "../../ui";
import { useSettingChoice } from "./use-setting-choice";

export interface LanguageChoice {
  readonly language: Language;
  readonly saving: boolean;
  readonly failed: boolean;
  readonly choose: (language: Language) => void;
}

const LanguageChoiceContext = createContext<LanguageChoice | null>(null);

export interface LanguageChoiceProviderProps {
  initialLanguage: Language;
  storage?: FirstPaintStorage;
  children: ReactNode;
}

export function LanguageChoiceProvider({
  initialLanguage,
  storage,
  children,
}: LanguageChoiceProviderProps): ReactElement {
  const { chosenId, saving, failed, choose } = useSettingChoice(
    "language",
    initialLanguage,
  );
  const language = isLanguage(chosenId) ? chosenId : DEFAULT_LANGUAGE;

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    writeFirstLanguage(storage ?? browserFirstPaintStorage(), language);
  }, [storage, language]);

  const choice = useMemo<LanguageChoice>(
    () => ({ language, saving, failed, choose }),
    [language, saving, failed, choose],
  );

  return (
    <LanguageChoiceContext.Provider value={choice}>
      <WordingProvider language={language}>{children}</WordingProvider>
    </LanguageChoiceContext.Provider>
  );
}

export function useLanguageChoice(): LanguageChoice {
  const choice = useContext(LanguageChoiceContext);
  if (choice === null) {
    throw new Error(
      "The language choice is only available inside its provider",
    );
  }
  return choice;
}
