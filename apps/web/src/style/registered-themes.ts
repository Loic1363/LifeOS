import { type ThemeModule, themeRegistryOf } from "./theme-registry";

export const themeRegistry = themeRegistryOf(
  import.meta.glob<ThemeModule>(["./themes/*.ts", "!./themes/*.test.ts"], {
    eager: true,
  }),
);

export const defaultTheme = themeRegistry.fallback;
