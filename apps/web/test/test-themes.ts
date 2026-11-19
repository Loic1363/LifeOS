import {
  themeRegistryOf,
  type ThemeModule,
  type ThemeRegistry,
} from "../src/style";

export const TEST_THEME_ID = "test-contrast";

export const registryWithTestTheme: ThemeRegistry = themeRegistryOf({
  ...import.meta.glob<ThemeModule>(
    ["../src/style/themes/*.ts", "!../src/style/themes/*.test.ts"],
    { eager: true },
  ),
  ...import.meta.glob<ThemeModule>("./themes/*.ts", { eager: true }),
});
