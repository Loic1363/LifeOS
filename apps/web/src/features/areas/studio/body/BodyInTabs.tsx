import { TargetIcon } from "@solar-icons/react/linear/target";
import type { ReactElement } from "react";
import { toLocalDate } from "../../../../data";
import {
  EmptySurface,
  MiniBars,
  StudioButton,
  StudioTabs,
  useWording,
} from "../../../../ui";
import { useOpenGoals } from "../../../goals/GoalsPanelProvider";
import { LoadFailure } from "../../LoadFailure";
import type { BodyAreaProps } from "../../styled-areas";
import { bodyTabSummaryOf } from "./body-tab-summaries";
import {
  BODY_GLYPHS,
  BODY_TABS,
  addressedBodyTab,
  bodyTabOf,
  type BodyTab,
  type BodyTabData,
} from "./body-tabs";
import { PatternsTab } from "./PatternsTab";
import { PlanTab } from "./PlanTab";
import { useBodyTabData } from "./use-body-tab-data";
import { WeightTab } from "./WeightTab";

const NO_VALUE = "–";

function OpenTab({
  tab,
  data,
  onEditGoals,
}: {
  tab: BodyTab;
  data: BodyTabData;
  onEditGoals: () => void;
}): ReactElement {
  switch (tab) {
    case "weight":
      return <WeightTab data={data} />;
    case "plan":
      return <PlanTab data={data} onEditGoals={onEditGoals} />;
    case "patterns":
      return <PatternsTab data={data} />;
  }
}

export function BodyInTabs({ views }: BodyAreaProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs;
  const openGoals = useOpenGoals();
  const load = useBodyTabData();
  const { data } = load;
  const current = bodyTabOf(views.current);
  return (
    <StudioTabs
      title={words.title}
      subtitle={
        load.today === undefined
          ? messages.common.loading
          : formats.formatCapitalized(
              formats.formatFullDate(toLocalDate(load.today)),
            )
      }
      label={words.tabList}
      area="body"
      actions={
        <StudioButton
          glyph={TargetIcon}
          label={words.editGoals}
          labelled
          onClick={openGoals}
        />
      }
      tabs={BODY_TABS.map((key) => {
        const summary =
          data === undefined || !load.weighed
            ? undefined
            : bodyTabSummaryOf(key, data, wording);
        return {
          key,
          label: words.tabs[key],
          href: views.hrefOf(addressedBodyTab(key)),
          glyph: BODY_GLYPHS[key],
          value: summary?.value ?? NO_VALUE,
          unit: summary?.unit ?? "",
          accent: "coral",
          chart:
            summary === undefined ? null : (
              <MiniBars
                bars={summary.bars}
                tone="area"
                floor={summary.floor}
                centered={summary.centered}
              />
            ),
        };
      })}
      current={current}
      onOpen={(key) => {
        views.open(addressedBodyTab(key));
      }}
    >
      {() => (
        <>
          <LoadFailure queries={load.queries} message={words.loadFailed} />
          {data === undefined ? (
            !load.queries.some(({ isError }) => isError) && (
              <EmptySurface message={messages.common.loading} size="lg" />
            )
          ) : !load.weighed ? (
            <EmptySurface message={words.noWeight} size="lg" />
          ) : (
            <OpenTab tab={current} data={data} onEditGoals={openGoals} />
          )}
        </>
      )}
    </StudioTabs>
  );
}
