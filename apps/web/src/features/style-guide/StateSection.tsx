import type { ReactElement } from "react";
import { ErrorPage } from "../errors/ErrorPage";
import { NotFoundPage } from "../errors/NotFoundPage";
import { ServerUnreachablePage } from "../errors/ServerUnreachablePage";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const ignoreAction = (): void => undefined;

const SAMPLE_DETAILS = `TypeError: Cannot read properties of undefined (reading 'weightKg')
    at bodyHeader (body-view.ts:212:31)
    at BodyPage (BodyPage.tsx:84:18)`;

export function StateSection(): ReactElement {
  return (
    <GuideSection
      title="States"
      description="Pages for an unknown address, an unexpected error and a server that does not answer. Sober and centered in the content area, with a small two-tone ghost: a light neutral body and near-black eyes. Technical details appear only in development."
    >
      <GuideGroup label="Not found">
        <div className={styles["stateSample"]}>
          <NotFoundPage onGoToToday={ignoreAction} />
        </div>
      </GuideGroup>
      <GuideGroup label="Unexpected error · details folded, development only">
        <div className={styles["stateSample"]}>
          <ErrorPage details={SAMPLE_DETAILS} onReload={ignoreAction} />
        </div>
      </GuideGroup>
      <GuideGroup label="Server unreachable">
        <div className={styles["stateSample"]}>
          <ServerUnreachablePage onRetry={ignoreAction} />
        </div>
      </GuideGroup>
    </GuideSection>
  );
}
