import type { SystemStatusResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useSystemStatus } from "../../data";
import {
  Button,
  PageHeader,
  StatusList,
  StatusMark,
  type StatusItem,
  useWording,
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
  const wording = useWording();
  const words = wording.messages.updates.status;
  const rows = statusRows(status, now, wording);
  const headline = statusHeadline(rows, wording);
  const items: StatusItem[] = rows.map((row) => ({
    ...row,
    ...(row.key === "services" && status.services.items.length > 0
      ? {
          extra: (
            <ul className={styles["services"]} aria-label={words.eachService}>
              {status.services.items.map((service) => (
                <li key={service.service} className={styles["service"]}>
                  <StatusMark
                    state={serviceState(service)}
                    label={serviceText(service, wording)}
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
      <section className={styles["section"]} aria-label={words.summary}>
        <div className={styles["headline"]} data-state={headline.state}>
          <div className={styles["headlineText"]}>
            <h2 className={styles["headlineTitle"]}>{headline.text}</h2>
            <span className={styles["note"]}>
              {words.checkedAt(
                wording.formats.formatFileDate(new Date(status.checkedAt)),
              )}
            </span>
          </div>
          {onCheckAgain !== undefined && (
            <Button onClick={onCheckAgain}>{words.checkAgain}</Button>
          )}
        </div>
      </section>
      <section className={styles["section"]} aria-label={words.checks}>
        <StatusList label={words.checksLabel} items={items} />
      </section>
    </>
  );
}

export function SystemStatusPage({
  onTab,
}: SystemStatusPageProps): ReactElement {
  const { common, settings } = useWording().messages;
  const status = useSystemStatus();
  return (
    <div className={styles["page"]}>
      <PageHeader title={settings.title} />
      <SettingsTabs current="status" onTab={onTab} />
      {status.data === undefined ? (
        <p className={styles["note"]}>
          {status.isError ? common.serverSilent : common.loading}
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
