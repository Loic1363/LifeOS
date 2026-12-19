import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

const SOURCE_FILES = "**/*.{ts,tsx}";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const layerImport = (layer) => `(^|/)${escapeRegex(layer)}(/|$)`;

const packageImport = (name) => `^${escapeRegex(name)}(/|$)`;

const relativeImportIntoApp = (app) =>
  `^(\\.\\./)+(apps/)?${escapeRegex(app)}(/|$)`;

const forbiddenAppPatterns = (app) => [
  {
    regex: relativeImportIntoApp(app),
    message: `apps/${app} is another application and must never be imported.`,
  },
  {
    regex: packageImport(`@lifeos/${app}`),
    message: `apps/${app} is another application and must never be imported.`,
  },
];

const restrictImports = (files, patterns) => ({
  files,
  rules: {
    "no-restricted-imports": ["error", { patterns }],
  },
});

const layerBoundary = ({
  root,
  otherApp,
  layer,
  forbiddenLayers,
  forbiddenPackages,
  extraPatterns = [],
}) =>
  restrictImports(
    [`${root}/${layer}/${SOURCE_FILES}`],
    [
      ...forbiddenAppPatterns(otherApp),
      ...extraPatterns,
      ...forbiddenLayers.map((forbiddenLayer) => ({
        regex: layerImport(forbiddenLayer),
        message: `The ${layer} layer must not depend on the ${forbiddenLayer} layer.`,
      })),
      ...forbiddenPackages.map((forbiddenPackage) => ({
        regex: packageImport(forbiddenPackage),
        message: `The ${layer} layer must not depend on ${forbiddenPackage}.`,
      })),
    ],
  );

const API_OUTSIDE_WORLD = ["@nestjs", "@prisma", "pg", "@lifeos/contracts"];

const API_LAYERS = [
  {
    layer: "domain",
    forbiddenLayers: ["application", "infrastructure", "interface"],
    forbiddenPackages: API_OUTSIDE_WORLD,
  },
  {
    layer: "application",
    forbiddenLayers: ["infrastructure", "interface"],
    forbiddenPackages: API_OUTSIDE_WORLD,
  },
  {
    layer: "infrastructure",
    forbiddenLayers: ["interface"],
    forbiddenPackages: ["@nestjs"],
  },
];

const WHOLE_ICON_SET_PATTERNS = [
  {
    regex: `^${escapeRegex("@solar-icons/react")}(/(bold|bold-duotone|broken|line-duotone|linear|outline|dynamic))?$`,
    message:
      "Import one icon from its own path, such as @solar-icons/react/linear/add, so the whole icon set is never bundled.",
  },
];

const SERVER_STATE_LIBRARY = "@tanstack/react-query";

const CHART_COMPUTATION_PATTERNS = ["d3-scale", "d3-shape", "d3-time"].map(
  (name) => ({
    regex: packageImport(name),
    message: `${name} computes chart geometry and may only be imported from apps/web/src/ui/charts.`,
  }),
);

const UI_LAYER = {
  forbiddenLayers: ["data", "features", "app"],
  forbiddenPackages: ["@lifeos/contracts", SERVER_STATE_LIBRARY],
};

const WEB_LAYERS = [
  {
    layer: "language",
    forbiddenLayers: ["style", "ui", "data", "features", "app"],
    forbiddenPackages: ["@lifeos/contracts", SERVER_STATE_LIBRARY, "react"],
  },
  {
    layer: "style",
    forbiddenLayers: ["ui", "data", "features", "app"],
    forbiddenPackages: ["@lifeos/contracts", SERVER_STATE_LIBRARY],
  },
  { layer: "ui", ...UI_LAYER },
  {
    layer: "data",
    forbiddenLayers: ["features", "app"],
    forbiddenPackages: [],
  },
  {
    layer: "features",
    forbiddenLayers: ["app"],
    forbiddenPackages: [SERVER_STATE_LIBRARY],
  },
  {
    layer: "app",
    forbiddenLayers: [],
    forbiddenPackages: [SERVER_STATE_LIBRARY],
  },
];

const SYSTEM_ACCESS = [
  "node:child_process",
  "node:fs",
  "node:fs/promises",
  "node:http",
  "node:net",
  "node:dns",
  "node:dns/promises",
];

const UPDATER_LAYERS = [
  {
    layer: "domain",
    forbiddenLayers: ["application", "infrastructure", "interface"],
    forbiddenPackages: SYSTEM_ACCESS,
  },
  {
    layer: "application",
    forbiddenLayers: ["infrastructure", "interface"],
    forbiddenPackages: SYSTEM_ACCESS,
  },
  {
    layer: "infrastructure",
    forbiddenLayers: ["interface"],
    forbiddenPackages: [],
  },
];

const updaterBoundary = (layer) =>
  restrictImports(
    [`apps/updater/src/${layer.layer}/${SOURCE_FILES}`],
    [
      ...forbiddenAppPatterns("api"),
      ...forbiddenAppPatterns("web"),
      ...layer.forbiddenLayers.map((forbiddenLayer) => ({
        regex: layerImport(forbiddenLayer),
        message: `The ${layer.layer} layer must not depend on the ${forbiddenLayer} layer.`,
      })),
      ...layer.forbiddenPackages.map((forbiddenPackage) => ({
        regex: packageImport(forbiddenPackage),
        message: `The ${layer.layer} layer must not reach the system through ${forbiddenPackage}.`,
      })),
    ],
  );

const layerBoundaries = [
  restrictImports([`apps/api/${SOURCE_FILES}`], forbiddenAppPatterns("web")),
  restrictImports(
    [`apps/updater/${SOURCE_FILES}`],
    [...forbiddenAppPatterns("api"), ...forbiddenAppPatterns("web")],
  ),
  ...UPDATER_LAYERS.map(updaterBoundary),
  restrictImports(
    [`apps/web/${SOURCE_FILES}`],
    [
      ...forbiddenAppPatterns("api"),
      ...WHOLE_ICON_SET_PATTERNS,
      ...CHART_COMPUTATION_PATTERNS,
    ],
  ),
  {
    files: [`packages/contracts/src/${SOURCE_FILES}`],
    ignores: ["packages/contracts/src/**/*.spec.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?!\\.\\.?/|zod$)",
              message:
                "packages/contracts depends only on zod: every other import must be relative.",
            },
          ],
        },
      ],
    },
  },
  ...API_LAYERS.map((layer) =>
    layerBoundary({ root: "apps/api/src", otherApp: "web", ...layer }),
  ),
  ...WEB_LAYERS.map((layer) =>
    layerBoundary({
      root: "apps/web/src",
      otherApp: "api",
      extraPatterns: [
        ...WHOLE_ICON_SET_PATTERNS,
        ...CHART_COMPUTATION_PATTERNS,
      ],
      ...layer,
    }),
  ),
  layerBoundary({
    root: "apps/web/src",
    otherApp: "api",
    extraPatterns: WHOLE_ICON_SET_PATTERNS,
    layer: "ui/charts",
    ...UI_LAYER,
  }),
];

export default defineConfig(
  {
    ignores: [
      "**/node_modules/",
      "**/dist/",
      "**/coverage/",
      "docs/",
      "apps/api/src/infrastructure/database/generated/",
    ],
  },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: [SOURCE_FILES],
    rules: {
      "@typescript-eslint/no-extraneous-class": [
        "error",
        { allowWithDecorator: true },
      ],
    },
  },
  ...layerBoundaries,
  prettier,
);
