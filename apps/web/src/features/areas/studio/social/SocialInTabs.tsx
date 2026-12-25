import type { SocialResponse } from "@lifeos/contracts";
import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import type { ReactElement } from "react";
import { toLocalDate, useSocial } from "../../../../data";
import {
  EmptySurface,
  MiniBars,
  StudioButton,
  StudioTabs,
  useWording,
} from "../../../../ui";
import { LoadFailure } from "../../LoadFailure";
import type { SocialAreaProps } from "../../styled-areas";
import { EveningsTab } from "./EveningsTab";
import { OutingsTab } from "./OutingsTab";
import { PeopleTab } from "./PeopleTab";
import { ScoreTab } from "./ScoreTab";
import { socialTabSummaryOf } from "./social-tab-summaries";
import {
  addressedSocialTab,
  SOCIAL_GLYPHS,
  SOCIAL_TABS,
  socialTabOf,
  type SocialTab,
} from "./social-tabs";

const NO_VALUE = "–";

function OpenTab({
  tab,
  social,
}: {
  tab: SocialTab;
  social: SocialResponse;
}): ReactElement {
  switch (tab) {
    case "outings":
      return <OutingsTab social={social} />;
    case "people":
      return <PeopleTab social={social} />;
    case "evenings":
      return <EveningsTab social={social} />;
    case "score":
      return <ScoreTab social={social} />;
  }
}

export function SocialInTabs({
  views,
  onLogOuting,
}: SocialAreaProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioSocialTabs;
  const query = useSocial();
  const social = query.data;
  const current = socialTabOf(views.current);
  return (
    <StudioTabs
      title={words.title}
      subtitle={
        social === undefined
          ? messages.common.loading
          : formats.formatCapitalized(
              formats.formatFullDate(toLocalDate(social.date)),
            )
      }
      label={words.tabList}
      actions={
        onLogOuting !== undefined && (
          <StudioButton
            glyph={AddCircleIcon}
            label={words.logOuting}
            labelled
            onClick={onLogOuting}
          />
        )
      }
      tabs={SOCIAL_TABS.map((key) => {
        const summary =
          social === undefined
            ? undefined
            : socialTabSummaryOf(key, social, wording);
        return {
          key,
          label: words.tabs[key],
          href: views.hrefOf(addressedSocialTab(key)),
          glyph: SOCIAL_GLYPHS[key],
          value: summary?.value ?? NO_VALUE,
          unit: summary?.unit ?? "",
          accent: "social",
          chart:
            summary === undefined ? null : (
              <MiniBars bars={summary.bars} keep={summary.keep} />
            ),
        };
      })}
      current={current}
      onOpen={(key) => {
        views.open(addressedSocialTab(key));
      }}
    >
      {() => (
        <>
          <LoadFailure queries={[query]} message={words.loadFailed} />
          {social === undefined ? (
            !query.isError && (
              <EmptySurface message={messages.common.loading} size="lg" />
            )
          ) : (
            <OpenTab tab={current} social={social} />
          )}
        </>
      )}
    </StudioTabs>
  );
}
