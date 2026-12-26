import { createContext, useContext } from "react";
import type { StudioTodaySpan } from "./studio-today-layout";

export const StudioTodaySpanContext = createContext<StudioTodaySpan>("split");

export function useStudioTodaySpan(): StudioTodaySpan {
  return useContext(StudioTodaySpanContext);
}
