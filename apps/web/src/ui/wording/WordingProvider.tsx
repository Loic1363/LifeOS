import {
  createContext,
  useContext,
  type ReactElement,
  type ReactNode,
} from "react";
import type { Language } from "../../language";
import { englishWording, wordingOf, type Wording } from "../../style";

const WordingContext = createContext<Wording>(englishWording);

export interface WordingProviderProps {
  language: Language;
  children: ReactNode;
}

export function WordingProvider({
  language,
  children,
}: WordingProviderProps): ReactElement {
  return (
    <WordingContext.Provider value={wordingOf(language)}>
      {children}
    </WordingContext.Provider>
  );
}

export function useWording(): Wording {
  return useContext(WordingContext);
}

export interface EnglishScopeProps {
  children: ReactNode;
}

export function EnglishScope({ children }: EnglishScopeProps): ReactElement {
  const { language } = useWording();
  return language === "en" ? (
    <>{children}</>
  ) : (
    <WordingProvider language="en">
      <div data-language-scope="" lang="en">
        {children}
      </div>
    </WordingProvider>
  );
}
