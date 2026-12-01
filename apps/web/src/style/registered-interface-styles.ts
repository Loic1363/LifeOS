import {
  type InterfaceStyleModule,
  interfaceStyleRegistryOf,
} from "./interface-style-registry";

export const interfaceStyleRegistry = interfaceStyleRegistryOf(
  import.meta.glob<InterfaceStyleModule>(
    ["./interface-styles/*.ts", "!./interface-styles/*.test.ts"],
    { eager: true },
  ),
);

export const defaultInterfaceStyle = interfaceStyleRegistry.fallback;
