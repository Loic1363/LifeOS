import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  applyTheme,
  defaultTheme,
  mediaQueriesOf,
  themeAttributes,
  themeRegistry,
  toCustomProperties,
  type CustomProperties,
  type MediaQueries,
  type Theme,
  type ThemeRegistry,
} from "../../style";
import styles from "./theme.module.css";

interface ThemeContextValue {
  readonly theme: Theme;
  readonly registry: ThemeRegistry;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: defaultTheme,
  registry: themeRegistry,
});

export interface ThemeProviderProps {
  theme: Theme;
  registry?: ThemeRegistry;
  children: ReactNode;
}

export function ThemeProvider({
  theme,
  registry = themeRegistry,
  children,
}: ThemeProviderProps): ReactElement {
  useLayoutEffect(() => {
    applyTheme(theme, document.documentElement);
  }, [theme]);
  const value = useMemo(() => ({ theme, registry }), [theme, registry]);
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export interface ThemeScopeProps {
  theme: Theme;
  properties?: CustomProperties;
  className?: string | undefined;
  children: ReactNode;
}

export function ThemeScope({
  theme,
  properties,
  className,
  children,
}: ThemeScopeProps): ReactElement {
  const { registry } = useContext(ThemeContext);
  const value = useMemo(() => ({ theme, registry }), [theme, registry]);
  const style = useMemo(
    (): CSSProperties => ({
      ...toCustomProperties(theme),
      ...properties,
      colorScheme: theme.scheme,
    }),
    [theme, properties],
  );
  const classNames = [styles["scope"], className].filter(
    (name) => name !== undefined,
  );
  return (
    <ThemeContext.Provider value={value}>
      <div
        className={classNames.join(" ")}
        style={style}
        {...themeAttributes(theme)}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  return useContext(ThemeContext).theme;
}

export function useThemeRegistry(): ThemeRegistry {
  return useContext(ThemeContext).registry;
}

export function useThemeMediaQueries(): MediaQueries {
  const { breakpointsPx } = useTheme().scale;
  return useMemo(() => mediaQueriesOf(breakpointsPx), [breakpointsPx]);
}
