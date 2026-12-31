import type { ReactElement } from "react";
import { defineOverridable } from "../../ui";
import type { AskedPeriod } from "./insights-period";
import type { InsightsTabKey } from "./insights-tabs";

export interface InsightsAddress {
  readonly page: InsightsTabKey;
  readonly asked: AskedPeriod;
  readonly read: (name: string) => string | null;
  readonly change: (name: string, value: string | null) => void;
  readonly onAsked: (asked: AskedPeriod) => void;
  readonly open: (page: InsightsTabKey) => void;
}

export interface InsightsScreenProps {
  address: InsightsAddress;
  classic: ReactElement;
}

function ClassicInsights({ classic }: InsightsScreenProps): ReactElement {
  return classic;
}

export const InsightsScreen = defineOverridable("insights", ClassicInsights);
