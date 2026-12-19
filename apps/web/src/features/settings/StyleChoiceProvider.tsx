import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  browserFirstPaintStorage,
  interfaceStyleRegistry,
  writeFirstStyle,
  type FirstPaintStorage,
  type InterfaceStyle,
  type InterfaceStyleRegistry,
} from "../../style";
import {
  InterfaceStyleProvider,
  useWording,
  type StyleOverrides,
} from "../../ui";
import { useSettingChoice } from "./use-setting-choice";

export interface StyleChoice {
  readonly interfaceStyle: InterfaceStyle;
  readonly styles: readonly InterfaceStyle[];
  readonly missingStyleId: string | null;
  readonly saving: boolean;
  readonly error: string | null;
  readonly choose: (styleId: string) => void;
}

const StyleChoiceContext = createContext<StyleChoice | null>(null);

export interface StyleChoiceProviderProps {
  initialStyleId: string;
  overrides?: StyleOverrides;
  registry?: InterfaceStyleRegistry;
  storage?: FirstPaintStorage;
  children: ReactNode;
}

export function StyleChoiceProvider({
  initialStyleId,
  overrides,
  registry = interfaceStyleRegistry,
  storage,
  children,
}: StyleChoiceProviderProps): ReactElement {
  const { chosenId, saving, failed, choose } = useSettingChoice(
    "styleId",
    initialStyleId,
  );
  const { styleSaveFailed } = useWording().messages.settings.appearance;
  const error = failed ? styleSaveFailed : null;
  const interfaceStyle = registry.resolve(chosenId);

  useEffect(() => {
    writeFirstStyle(storage ?? browserFirstPaintStorage(), interfaceStyle.id);
  }, [storage, interfaceStyle]);

  const choice = useMemo<StyleChoice>(
    () => ({
      interfaceStyle,
      styles: registry.styles,
      missingStyleId: registry.find(chosenId) === null ? chosenId : null,
      saving,
      error,
      choose,
    }),
    [interfaceStyle, registry, chosenId, saving, error, choose],
  );

  return (
    <StyleChoiceContext.Provider value={choice}>
      <InterfaceStyleProvider
        styleId={interfaceStyle.id}
        basedOn={interfaceStyle.basedOn}
        {...(overrides === undefined ? {} : { overrides })}
      >
        {children}
      </InterfaceStyleProvider>
    </StyleChoiceContext.Provider>
  );
}

export function useStyleChoice(): StyleChoice {
  const choice = useContext(StyleChoiceContext);
  if (choice === null) {
    throw new Error("The style choice is only available inside its provider");
  }
  return choice;
}
