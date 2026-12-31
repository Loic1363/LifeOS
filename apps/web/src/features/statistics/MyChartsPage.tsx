import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import type { ReactElement } from "react";
import {
  AlertBanner,
  Button,
  Icon,
  useTheme,
  type BoardSpan,
  useWording,
} from "../../ui";
import { NEW_CHART, draftOf, offeredCharts } from "./chart-draft";
import { ChartEditor } from "./ChartEditor";
import { InsightsFrame, type InsightsTabNavigation } from "./InsightsFrame";
import styles from "./my-charts.module.css";
import { MyChart } from "./MyChart";
import { ReadyMadeCharts } from "./ReadyMadeCharts";
import { useMyCharts } from "./use-my-charts";

export function MyChartsPage({
  asked,
  onTab,
}: InsightsTabNavigation): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics.myCharts;
  const {
    list,
    insights,
    charts,
    answer,
    content,
    editing,
    busy,
    failure,
    moved,
    announced,
    edit: setEditing,
    move,
    save,
    remove,
    add,
  } = useMyCharts();
  const { sizesPx } = useTheme().scale;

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
                  remove(chart);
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
            onAdd={add}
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
