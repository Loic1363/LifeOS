import type { CalendarDateText } from "@lifeos/contracts";
import { useMemo } from "react";
import {
  useDefaultDay,
  useFreshStart,
  useWeightPlan,
  useWeights,
  wholeWeightHistory,
} from "../../../../data";
import type { RetryableQuery } from "../../LoadFailure";
import { useDayHistory } from "../use-day-history";
import type { BodyTabData } from "./body-tabs";

export interface BodyTabLoad {
  readonly today: CalendarDateText | undefined;
  readonly data: BodyTabData | undefined;
  readonly weighed: boolean;
  readonly queries: readonly RetryableQuery[];
}

export function useBodyTabData(): BodyTabLoad {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const weights = useWeights(
    today === undefined ? undefined : wholeWeightHistory(today),
  );
  const plan = useWeightPlan();
  const freshStart = useFreshStart();
  const { history, historyQueries } = useDayHistory(today);
  const logged = weights.data?.weights;
  const planned = plan.data;
  const fresh = freshStart.data;
  const data = useMemo(
    (): BodyTabData | undefined =>
      today === undefined ||
      logged === undefined ||
      planned === undefined ||
      fresh === undefined ||
      history === undefined
        ? undefined
        : {
            today,
            weights: logged,
            plan: planned,
            freshStartDate: fresh.trackingStartDate,
            days: history,
          },
    [today, logged, planned, fresh, history],
  );
  return {
    today,
    data,
    weighed: logged?.some((weight) => !weight.estimated) === true,
    queries: [defaultDay, weights, plan, freshStart, ...historyQueries],
  };
}
