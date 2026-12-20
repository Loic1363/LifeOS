import { THEME_ID_MAX_LENGTH, THEME_ID_PATTERN } from "./theme-registry";

export const DEFAULT_STYLE_ID = "atlas";
export const CLASSIC_STYLE_ID = "classic";
export const STYLE_ID_PATTERN = THEME_ID_PATTERN;
export const STYLE_ID_MAX_LENGTH = THEME_ID_MAX_LENGTH;

export interface InterfaceStyle {
  readonly id: string;
  readonly label: string;
  readonly basedOn?: string;
  readonly continuousTopBar?: boolean;
  readonly hidesSidebarScrollbar?: boolean;
}

export interface InterfaceStyleModule {
  readonly interfaceStyle?: InterfaceStyle;
}

export type InterfaceStyleModules = Readonly<
  Record<string, InterfaceStyleModule>
>;

export interface InterfaceStyleRegistry {
  readonly styles: readonly InterfaceStyle[];
  readonly fallback: InterfaceStyle;
  readonly find: (styleId: string) => InterfaceStyle | null;
  readonly resolve: (styleId: string | null) => InterfaceStyle;
}

function styleOf(path: string, module: InterfaceStyleModule): InterfaceStyle {
  const { interfaceStyle } = module;
  if (interfaceStyle === undefined) {
    throw new Error(`The style file "${path}" must export an "interfaceStyle"`);
  }
  if (
    !STYLE_ID_PATTERN.test(interfaceStyle.id) ||
    interfaceStyle.id.length > STYLE_ID_MAX_LENGTH
  ) {
    throw new Error(
      `The style of "${path}" needs an id made of lower-case words joined by hyphens, received "${interfaceStyle.id}"`,
    );
  }
  return interfaceStyle;
}

function defaultFirst(first: InterfaceStyle, second: InterfaceStyle): number {
  if (first.id === DEFAULT_STYLE_ID || second.id === DEFAULT_STYLE_ID) {
    return first.id === DEFAULT_STYLE_ID ? -1 : 1;
  }
  return first.label.localeCompare(second.label);
}

function checkBase(
  { id, basedOn }: InterfaceStyle,
  byId: ReadonlyMap<string, InterfaceStyle>,
): void {
  if (basedOn === undefined) {
    return;
  }
  const base = byId.get(basedOn);
  if (base === undefined || base.id === id) {
    throw new Error(
      `The style "${id}" is based on "${basedOn}", which is not another registered style`,
    );
  }
  if (base.basedOn !== undefined) {
    throw new Error(
      `The style "${id}" is based on "${basedOn}", which is itself based on another style`,
    );
  }
}

export function interfaceStyleRegistryOf(
  modules: InterfaceStyleModules,
): InterfaceStyleRegistry {
  const byId = new Map<string, InterfaceStyle>();
  for (const [path, module] of Object.entries(modules)) {
    const interfaceStyle = styleOf(path, module);
    if (byId.has(interfaceStyle.id)) {
      throw new Error(
        `Two style files define the style "${interfaceStyle.id}"`,
      );
    }
    byId.set(interfaceStyle.id, interfaceStyle);
  }
  const fallback = byId.get(DEFAULT_STYLE_ID);
  if (fallback === undefined) {
    throw new Error(`No style file defines the style "${DEFAULT_STYLE_ID}"`);
  }
  for (const interfaceStyle of byId.values()) {
    checkBase(interfaceStyle, byId);
  }
  const find = (styleId: string): InterfaceStyle | null =>
    byId.get(styleId) ?? null;
  return {
    styles: [...byId.values()].sort(defaultFirst),
    fallback,
    find,
    resolve: (styleId) => (styleId === null ? null : find(styleId)) ?? fallback,
  };
}
