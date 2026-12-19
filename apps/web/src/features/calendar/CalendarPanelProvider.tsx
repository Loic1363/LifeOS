import type { AutomaticSource, Calendar } from "@lifeos/contracts";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useCalendarActions, useCalendars } from "../../data";
import { CalendarPanel } from "./CalendarPanel";
import { EnglishScope } from "../../ui";

export interface CalendarPanelControl {
  readonly openNew: () => void;
  readonly openEdit: (calendar: Calendar) => void;
}

interface PanelTarget {
  readonly calendar: Calendar | null;
}

const NO_SOURCES: readonly AutomaticSource[] = [];

const CalendarPanelContext = createContext<CalendarPanelControl | null>(null);

export interface CalendarPanelProviderProps {
  children: ReactNode;
}

export function CalendarPanelProvider({
  children,
}: CalendarPanelProviderProps): ReactElement {
  const [target, setTarget] = useState<PanelTarget | null>(null);
  const actions = useCalendarActions();
  const sources = useCalendars().data?.sources ?? NO_SOURCES;
  const control = useMemo<CalendarPanelControl>(
    () => ({
      openNew: () => {
        setTarget({ calendar: null });
      },
      openEdit: (calendar) => {
        setTarget({ calendar });
      },
    }),
    [],
  );

  return (
    <CalendarPanelContext.Provider value={control}>
      {children}
      {target !== null && (
        <EnglishScope>
          <CalendarPanel
            key={target.calendar?.id ?? "new"}
            calendar={target.calendar}
            sources={sources}
            actions={actions}
            onClose={() => {
              setTarget(null);
            }}
          />
        </EnglishScope>
      )}
    </CalendarPanelContext.Provider>
  );
}

export function useCalendarPanel(): CalendarPanelControl {
  const control = useContext(CalendarPanelContext);
  if (control === null) {
    throw new Error("The calendar panel is only available inside its provider");
  }
  return control;
}
