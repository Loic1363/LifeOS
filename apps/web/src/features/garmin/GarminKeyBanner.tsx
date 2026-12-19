import type { ReactElement } from "react";
import { useGarminStatus } from "../../data";
import { AlertBanner, useWording } from "../../ui";
import styles from "./garmin.module.css";
import { keyExpiryNotice } from "./sync-view";

export function GarminKeyBanner(): ReactElement | null {
  const status = useGarminStatus();
  const notice = keyExpiryNotice(status.data, useWording());
  return notice === null ? null : (
    <div className={styles["banner"]}>
      <AlertBanner message={notice} />
    </div>
  );
}
