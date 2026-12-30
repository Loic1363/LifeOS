import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import type { ReactElement } from "react";
import { AlertBanner, Icon, useWording, type StudioSpan } from "../../../ui";
import { LoadFailure } from "../../areas/LoadFailure";
import { NEW_CHART, draftOf, offeredCharts } from "../chart-draft";
import { ChartEditor } from "../ChartEditor";
import { MyChart } from "../MyChart";
import { ReadyMadeCharts } from "../ReadyMadeCharts";
import { useMyCharts } from "../use-my-charts";
import styles from "./my-charts-tab.module.css";

export interface MyChartsTabProps {
  span: StudioSpan;
}

export function MyChartsTab({ span }: MyChartsTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics.myCharts;
  const studioWords = wording.messages.studioInsights.myCharts;
  const charts = useMyCharts();
  const narrow = span === "phone" || span === "single";
  const offers = offeredCharts(charts.charts, wording);
  const open = (): void => {
    charts.edit({ id: null, draft: NEW_CHART });
  };
  return (
    <>
      <LoadFailure
        queries={[charts.list, charts.insights]}
        message={wording.messages.statistics.loadFailed}
      />
      {charts.list.data === undefined ? (
        !charts.list.isError && (
          <div className={styles["waiting"]} aria-busy="true" />
        )
      ) : (
        <div
          ref={charts.content}
          className={styles["content"]}
          data-state={charts.charts.length === 0 ? "empty" : "charts"}
          tabIndex={-1}
        >
          <p className={styles["announcement"]} role="status">
            {charts.announced}
          </p>
          {charts.failure !== null && <AlertBanner message={charts.failure} />}
          <ul
            className={styles["tiles"]}
            aria-label={words.title}
            data-columns={narrow ? "one" : "two"}
          >
            {charts.charts.map((chart, index) => (
              <MyChart
                key={chart.id}
                chart={chart}
                answer={charts.answer}
                span={narrow ? "narrow" : "regular"}
                first={index === 0}
                last={index === charts.charts.length - 1}
                moved={charts.moved}
                onMove={(by) => {
                  charts.move(chart, by);
                }}
                onEdit={() => {
                  charts.edit({ id: chart.id, draft: draftOf(chart) });
                }}
                onDelete={() => {
                  charts.remove(chart);
                }}
              />
            ))}
            <li className={styles["newTile"]}>
              <button
                type="button"
                className={styles["newChart"]}
                onClick={open}
              >
                <span className={styles["newTitle"]}>
                  <Icon glyph={AddCircleIcon} />
                  {words.newChart}
                </span>
                <span className={styles["hint"]}>
                  {studioWords.newChartHint}
                </span>
              </button>
            </li>
          </ul>
          {offers.length > 0 && (
            <ReadyMadeCharts
              offers={offers}
              empty={charts.charts.length === 0}
              busy={charts.busy}
              onAdd={charts.add}
            />
          )}
        </div>
      )}
      {charts.editing !== null && (
        <ChartEditor
          title={charts.editing.id === null ? words.newChart : words.editChart}
          initial={charts.editing.draft}
          period={charts.answer}
          span={narrow ? "narrow" : "regular"}
          onSave={charts.save}
          onClose={() => {
            charts.edit(null);
          }}
        />
      )}
    </>
  );
}
