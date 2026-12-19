import {
  createContext,
  useContext,
  useMemo,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { CLASSIC_STYLE_ID } from "../../style";

export interface StyleOverride {
  readonly slotName: string;
  readonly render: (props: object) => ReactElement;
}

export type StyleOverrides = Readonly<Record<string, readonly StyleOverride[]>>;

export interface OverridableComponent<Props extends object> {
  (props: Props): ReactElement;
  readonly slotName: string;
  readonly Classic: ComponentType<Props>;
}

interface InterfaceStyleContextValue {
  readonly styleId: string;
  readonly basedOn: string | null;
  readonly overrides: StyleOverrides;
}

const NO_OVERRIDES: StyleOverrides = {};

const InterfaceStyleContext = createContext<InterfaceStyleContextValue>({
  styleId: CLASSIC_STYLE_ID,
  basedOn: null,
  overrides: NO_OVERRIDES,
});

export interface InterfaceStyleProviderProps {
  styleId: string;
  basedOn?: string | undefined;
  overrides?: StyleOverrides;
  children: ReactNode;
}

export function InterfaceStyleProvider({
  styleId,
  basedOn,
  overrides = NO_OVERRIDES,
  children,
}: InterfaceStyleProviderProps): ReactElement {
  const value = useMemo(
    () => ({ styleId, basedOn: basedOn ?? null, overrides }),
    [styleId, basedOn, overrides],
  );
  return (
    <InterfaceStyleContext.Provider value={value}>
      {children}
    </InterfaceStyleContext.Provider>
  );
}

export function useInterfaceStyleId(): string {
  return useContext(InterfaceStyleContext).styleId;
}

function useStyleOverride(slotName: string): StyleOverride | null {
  const { styleId, basedOn, overrides } = useContext(InterfaceStyleContext);
  const overrideIn = (id: string): StyleOverride | null =>
    overrides[id]?.find((override) => override.slotName === slotName) ?? null;
  return overrideIn(styleId) ?? (basedOn === null ? null : overrideIn(basedOn));
}

export function useIsOverridden({
  slotName,
}: Pick<OverridableComponent<object>, "slotName">): boolean {
  return useStyleOverride(slotName) !== null;
}

export function defineOverridable<Props extends object>(
  slotName: string,
  Classic: ComponentType<Props>,
): OverridableComponent<Props> {
  function Overridable(props: Props): ReactElement {
    const override = useStyleOverride(slotName);
    return override === null ? <Classic {...props} /> : override.render(props);
  }
  return Object.assign(Overridable, { slotName, Classic });
}

export function overrideOf<Props extends object>(
  slot: OverridableComponent<Props>,
  Override: ComponentType<Props>,
): StyleOverride {
  return {
    slotName: slot.slotName,
    render: (props) => <Override {...(props as Props)} />,
  };
}
