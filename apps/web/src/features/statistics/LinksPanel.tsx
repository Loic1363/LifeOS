import type {
  StatisticsInsightsResponse,
  StatisticsSeriesKey,
} from "@lifeos/contracts";
import { useId, useState, type ReactElement } from "react";
import { AreaMarker, LinkButton, useWording } from "../../ui";
import {
  LINKS_SHOWN,
  linkViews,
  noLinkMessage,
  longerPeriodText,
  shortPeriodNote,
  type LinkView,
} from "./insights-view";
import styles from "./insights.module.css";

function Link({
  link,
  onSelect,
}: {
  link: LinkView;
  onSelect: () => void;
}): ReactElement {
  return (
    <button
      type="button"
      className={styles["link"]}
      aria-pressed={link.selected}
      onClick={onSelect}
    >
      <span className={styles["linkMarkers"]}>
        {link.areas.map((area, index) => (
          <AreaMarker key={index} area={area} />
        ))}
      </span>
      <span className={styles["linkText"]}>{link.text}</span>
      <span className={styles["linkDetail"]}>
        <span className={styles["linkStrength"]}>{link.strength}</span>
        {link.detail}
      </span>
    </button>
  );
}

export interface LinksPanelProps {
  answer: StatisticsInsightsResponse;
  chosen: readonly StatisticsSeriesKey[];
  onSelect: (series: readonly StatisticsSeriesKey[]) => void;
  onShowLongerPeriod: () => void;
}

export function LinksPanel({
  answer,
  chosen,
  onSelect,
  onShowLongerPeriod,
}: LinksPanelProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics.overview;
  const headingId = useId();
  const [all, setAll] = useState(false);
  const links = linkViews(answer, chosen, wording);
  const shown = all ? links : links.slice(0, LINKS_SHOWN);
  const hidden = links.length - LINKS_SHOWN;
  const message = noLinkMessage(answer, wording);
  const shortNote = shortPeriodNote(answer, wording);
  const longerPeriod = longerPeriodText(answer, wording);
  return (
    <section className={styles["block"]} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles["heading"]}>
        {words.links}
      </h2>
      {message !== null && <p className={styles["quiet"]}>{message}</p>}
      {shown.length > 0 && (
        <ol className={styles["links"]} aria-labelledby={headingId}>
          {shown.map((link) => (
            <li key={link.key}>
              <Link
                link={link}
                onSelect={() => {
                  onSelect(link.series);
                }}
              />
            </li>
          ))}
        </ol>
      )}
      {hidden > 0 && (
        <p>
          <LinkButton
            onClick={() => {
              setAll(!all);
            }}
          >
            {all ? words.showFewer : words.showMore(hidden)}
          </LinkButton>
        </p>
      )}
      {shortNote !== null && (
        <p className={styles["quiet"]}>
          {shortNote}
          {longerPeriod !== null && (
            <>
              {" "}
              <LinkButton onClick={onShowLongerPeriod}>
                {longerPeriod}
              </LinkButton>
            </>
          )}
        </p>
      )}
    </section>
  );
}
