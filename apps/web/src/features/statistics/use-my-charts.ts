import type {
  StatisticsChart,
  StatisticsChartInput,
  StatisticsInsightsResponse,
  StatisticsChartsResponse,
} from "@lifeos/contracts";
import { useRef, useState, type RefObject } from "react";
import {
  useStatisticsChartActions,
  useStatisticsCharts,
  useStatisticsInsights,
  type ServerState,
} from "../../data";
import { useWording } from "../../ui";
import type { ChartDraft } from "./chart-draft";
import { movedIds } from "./my-charts-view";
import type { ChartMove } from "./MyChart";

export interface ChartEditing {
  readonly id: number | null;
  readonly draft: ChartDraft;
}

export interface MyCharts {
  readonly list: ServerState<StatisticsChartsResponse>;
  readonly insights: ServerState<StatisticsInsightsResponse>;
  readonly charts: readonly StatisticsChart[];
  readonly answer: StatisticsInsightsResponse | undefined;
  readonly content: RefObject<HTMLDivElement | null>;
  readonly editing: ChartEditing | null;
  readonly busy: boolean;
  readonly failure: string | null;
  readonly moved: ChartMove | null;
  readonly announced: string;
  readonly edit: (editing: ChartEditing | null) => void;
  readonly move: (chart: StatisticsChart, by: -1 | 1) => void;
  readonly save: (draft: ChartDraft) => Promise<void>;
  readonly remove: (chart: StatisticsChart) => void;
  readonly add: (chart: StatisticsChartInput) => void;
}

const NO_CHARTS: readonly StatisticsChart[] = [];

export function useMyCharts(): MyCharts {
  const wording = useWording();
  const words = wording.messages.statistics.myCharts;
  const list = useStatisticsCharts();
  const insights = useStatisticsInsights(null, wording.language);
  const actions = useStatisticsChartActions();
  const content = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<ChartEditing | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [moved, setMoved] = useState<ChartMove | null>(null);
  const [announced, setAnnounced] = useState("");
  const charts = list.data?.charts ?? NO_CHARTS;

  const run = (
    change: () => Promise<unknown>,
    message: string,
    done: () => void,
  ): void => {
    if (busy) {
      return;
    }
    setBusy(true);
    setFailure(null);
    change()
      .then(done)
      .catch((error: unknown) => {
        console.warn("The charts could not be changed", error);
        setFailure(message);
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return {
    list,
    insights,
    charts,
    answer: insights.data,
    content,
    editing,
    busy,
    failure,
    moved,
    announced,
    edit: setEditing,
    move: ({ id, title }, by) => {
      const ids = movedIds(charts, id, by);
      run(
        () => actions.reorder(ids),
        words.moveFailed(title),
        () => {
          setMoved({ id, by });
          setAnnounced(words.place(title, ids.indexOf(id) + 1, ids.length));
        },
      );
    },
    save: async (draft) => {
      const id = editing?.id ?? null;
      await (id === null ? actions.add(draft) : actions.change(id, draft));
      setEditing(null);
    },
    remove: (chart) => {
      run(
        () => actions.remove(chart.id),
        words.deleteFailed(chart.title),
        () => {
          setAnnounced(words.deleted(chart.title));
          content.current?.focus();
        },
      );
    },
    add: (chart) => {
      run(
        () => actions.add(chart),
        words.addFailed(chart.title),
        () => {
          setAnnounced(words.added(chart.title));
          content.current?.focus();
        },
      );
    },
  };
}
