import type { StatisticsChart } from "@lifeos/contracts";
import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import { useRef, useState, type ReactElement } from "react";
import {
  useStatisticsChartActions,
  useStatisticsCharts,
  useStatisticsInsights,
} from "../../data";
import {
  AlertBanner,
  Button,
  Icon,
  useTheme,
  type BoardSpan,
  useWording,
} from "../../ui";
import {
  NEW_CHART,
  draftOf,
  offeredCharts,
  type ChartDraft,
} from "./chart-draft";
import { ChartEditor } from "./ChartEditor";
import { InsightsFrame, type InsightsTabNavigation } from "./InsightsFrame";
import { movedIds } from "./my-charts-view";
import styles from "./my-charts.module.css";
import { MyChart, type ChartMove } from "./MyChart";
import { ReadyMadeCharts } from "./ReadyMadeCharts";

interface Editing {
  readonly id: number | null;
  readonly draft: ChartDraft;
}

const NO_CHARTS: readonly StatisticsChart[] = [];

export function MyChartsPage({
  asked,
  onTab,
}: InsightsTabNavigation): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics.myCharts;
  const list = useStatisticsCharts();
  const insights = useStatisticsInsights(null, wording.language);
  const actions = useStatisticsChartActions();
  const { sizesPx } = useTheme().scale;
  const content = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [moved, setMoved] = useState<ChartMove | null>(null);
  const [announced, setAnnounced] = useState("");
  const charts = list.data?.charts ?? NO_CHARTS;
  const { data: answer } = insights;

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

  const move = ({ id, title }: StatisticsChart, by: -1 | 1): void => {
    const ids = movedIds(charts, id, by);
    run(
      () => actions.reorder(ids),
      words.moveFailed(title),
      () => {
        setMoved({ id, by });
        setAnnounced(words.place(title, ids.indexOf(id) + 1, ids.length));
      },
    );
  };

  const save = async (draft: ChartDraft): Promise<void> => {
    const id = editing?.id ?? null;
    await (id === null ? actions.add(draft) : actions.change(id, draft));
    setEditing(null);
  };

  const body = (width: number): ReactElement | null => {
    if (list.isError || insights.isError) {
      return null;
    }
    if (list.data === undefined) {
      return (
        <div
          className={styles["content"]}
          data-state="loading"
          aria-busy="true"
        />
      );
    }
    const span: BoardSpan =
      width > 0 && width < sizesPx.insightsTwoColumns ? "narrow" : "regular";
    const offers = offeredCharts(charts, wording);
    return (
      <div
        ref={content}
        className={styles["content"]}
        data-state={charts.length === 0 ? "empty" : "charts"}
        tabIndex={-1}
      >
        <p className={styles["announcement"]} role="status">
          {announced}
        </p>
        {failure !== null && <AlertBanner message={failure} />}
        {charts.length > 0 && (
          <ul
            className={styles["charts"]}
            aria-label={words.title}
            data-span={span}
            data-columns={width >= sizesPx.insightsSplit ? "two" : "one"}
          >
            {charts.map((chart, index) => (
              <MyChart
                key={chart.id}
                chart={chart}
                answer={answer}
                span={span}
                first={index === 0}
                last={index === charts.length - 1}
                moved={moved}
                onMove={(by) => {
                  move(chart, by);
                }}
                onEdit={() => {
                  setEditing({ id: chart.id, draft: draftOf(chart) });
                }}
                onDelete={() => {
                  run(
                    () => actions.remove(chart.id),
                    words.deleteFailed(chart.title),
                    () => {
                      setAnnounced(words.deleted(chart.title));
                      content.current?.focus();
                    },
                  );
                }}
              />
            ))}
          </ul>
        )}
        {offers.length > 0 && (
          <ReadyMadeCharts
            offers={offers}
            empty={charts.length === 0}
            busy={busy}
            onAdd={(chart) => {
              run(
                () => actions.add(chart),
                words.addFailed(chart.title),
                () => {
                  setAnnounced(words.added(chart.title));
                  content.current?.focus();
                },
              );
            }}
          />
        )}
      </div>
    );
  };

  return (
    <InsightsFrame
      tab="myCharts"
      queries={[list, insights]}
      asked={asked}
      onTab={onTab}
      actions={() => (
        <Button
          variant="primary"
          icon={<Icon glyph={AddCircleIcon} />}
          disabled={list.data === undefined}
          onClick={() => {
            setEditing({ id: null, draft: NEW_CHART });
          }}
        >
          {words.newChart}
        </Button>
      )}
      line={words.line}
    >
      {(width) => (
        <>
          {body(width)}
          {editing !== null && (
            <ChartEditor
              title={editing.id === null ? words.newChart : words.editChart}
              initial={editing.draft}
              period={answer}
              span={
                width > 0 && width < sizesPx.insightsTwoColumns
                  ? "narrow"
                  : "regular"
              }
              onSave={save}
              onClose={() => {
                setEditing(null);
              }}
            />
          )}
        </>
      )}
    </InsightsFrame>
  );
}
