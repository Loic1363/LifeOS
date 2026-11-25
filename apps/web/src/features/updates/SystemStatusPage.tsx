import type { SystemStatusResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useSystemStatus } from "../../data";
import { formatFileDate } from "../../style";
import {
  Button,
  PageHeader,
  StatusList,
  StatusMark,
  type StatusItem,
} from "../../ui";
import { SettingsTabs, type SettingsTabKey } from "../settings/SettingsTabs";
import { serviceState } from "./service-state";
import { serviceText, statusHeadline, statusRows } from "./system-status-view";
import styles from "./updates.module.css";

export interface SystemStatusPageProps {
  onTab: (key: SettingsTabKey) => void;
}

export interface SystemStatusViewProps {
  status: SystemStatusResponse;
  now: Date;
  onCheckAgain?: () => void;
}

export function SystemStatusView({
  status,
  now,
  onCheckAgain,
}: SystemStatusViewProps): ReactElement {
  const rows = statusRows(status, now);
  const headline = statusHeadline(rows);
  const items: StatusItem[] = rows.map((row) => ({
    ...row,
    ...(row.key === "services" && status.services.items.length > 0
      ? {
          extra: (
            <ul className={styles["services"]} aria-label="Each service">
              {status.services.items.map((service) => (
                <li key={service.service} className={styles["service"]}>
                  <StatusMark
                    state={serviceState(service)}
                    label={serviceText(service)}
                  />
                </li>
              ))}
            </ul>
          ),
        }
      : {}),
  }));
  return (
    <>
      <section className={styles["section"]} aria-label="Summary">
        <div className={styles["headline"]} data-state={headline.state}>
          <div className={styles["headlineText"]}>
            <h2 className={styles["headlineTitle"]}>{headline.text}</h2>
            <span className={styles["note"]}>
              Checked {formatFileDate(new Date(status.checkedAt))}
            </span>
          </div>
          {onCheckAgain !== undefined && (
            <Button onClick={onCheckAgain}>Check again</Button>
          )}
        </div>
      </section>
      <section className={styles["section"]} aria-label="Checks">
        <StatusList label="Checks, problems first" items={items} />
      </section>
    </>
  );
}

export function SystemStatusPage({
  onTab,
}: SystemStatusPageProps): ReactElement {
  const status = useSystemStatus();
  return (
    <div className={styles["page"]}>
      <PageHeader title="Settings" />
      <SettingsTabs current="status" onTab={onTab} />
      {status.data === undefined ? (
        <p className={styles["note"]}>
          {status.isError
            ? "The server did not answer. Try again later."
            : "Loading…"}
        </p>
      ) : (
        <SystemStatusView
          status={status.data}
          now={new Date()}
          onCheckAgain={() => {
            void status.refetch();
          }}
        />
      )}
    </div>
  );
}
