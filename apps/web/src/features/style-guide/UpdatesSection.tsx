import { useState, type ReactElement } from "react";
import {
  SectionTabs,
  StatusList,
  StatusMark,
  StepList,
  type StatusItem,
  type StepItem,
} from "../../ui";
import { InstallDialog } from "../updates/InstallDialog";
import { OperationProgress } from "../updates/OperationProgress";
import { ReleaseNotes } from "../updates/ReleaseNotes";
import { SystemStatusView } from "../updates/SystemStatusPage";
import { NoticeDialog, UpdateDialog } from "../updates/UpdateDialog";
import {
  RESTORING_PLAN,
  ROLLED_BACK_OPERATION,
  RUNNING_OPERATION,
  SAMPLE_OLDER_RELEASE,
  SAMPLE_RELEASE,
  STATUS_WITH_PROBLEMS,
  SUCCEEDED_OPERATION,
} from "../updates/update-samples";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const TABS = [
  { key: "general", label: "General", href: "#general" },
  { key: "versions", label: "Versions", href: "#versions" },
  { key: "status", label: "System status", href: "#status" },
] as const;

const STEPS: readonly StepItem[] = [
  { key: "done", label: "Back up the database", state: "done" },
  {
    key: "running",
    label: "Start 0.2.1",
    state: "running",
    detail: "Waiting for the API to be healthy",
  },
  { key: "waiting", label: "Check that 0.2.1 is healthy", state: "waiting" },
  { key: "failed", label: "Start 0.2.2", state: "failed" },
  { key: "skipped", label: "Remove the database kept aside", state: "skipped" },
];

const STATUS: readonly StatusItem[] = [
  {
    key: "problem",
    state: "problem",
    title: "Free space of the LifeOS data",
    detail: "2.5 GiB free of 477 GiB.",
    action: "Updates are refused below 3 GB free.",
  },
  {
    key: "warning",
    state: "warning",
    title: "Registry token",
    detail: "It expires in 18 days (2026-12-20).",
    action: "Renew it on the server.",
  },
  {
    key: "unknown",
    state: "unknown",
    title: "Free space of the share",
    detail: "Files is not set up on this server.",
  },
  {
    key: "ok",
    state: "ok",
    title: "Database",
    detail: "The database answers.",
  },
];

const LONG_NOTES = [
  "- 0034 — Fresh start: reset chosen statistics",
  "- 0034 — The weight curve is completed with estimated days",
  "- 0034 — Undo of a fresh start for 7 days",
  "- 0034 — The registry token date shows in full",
  "- 0034 — Long release notes are folded",
  "- 0034 — The installed version says so once",
  "- 0034 — System status reads as one line per check",
].join("\n");

const NOW = new Date("2026-12-01T20:03:12.000Z");
const quiet = (): void => undefined;

export function UpdatesSection(): ReactElement {
  const [tab, setTab] = useState("versions");
  return (
    <GuideSection
      title="Updates and status"
      description="The parts of Settings → Versions and Settings → System status: tabs, steps of an installation, status marks and rows, release notes, the update dialog, the notice after a night, the progress view and the warning of a rollback."
    >
      <GuideGroup label="Section tabs">
        <SectionTabs
          label="Settings"
          tabs={TABS}
          current={tab}
          onFollow={setTab}
        />
      </GuideGroup>
      <GuideGroup label="Status marks and rows">
        <div className={styles["row"]}>
          <StatusMark state="ok" label="Fine" />
          <StatusMark state="warning" label="To watch" />
          <StatusMark state="problem" label="Problem" />
          <StatusMark state="unknown" label="Not known" />
        </div>
        <StatusList label="Sample checks" items={STATUS} />
      </GuideGroup>
      <GuideGroup label="Steps">
        <StepList label="Sample steps" steps={STEPS} />
      </GuideGroup>
      <GuideGroup label="Release notes">
        <ReleaseNotes
          notes={SAMPLE_RELEASE.notes}
          sourceUrl={SAMPLE_RELEASE.sourceUrl}
        />
      </GuideGroup>
      <GuideGroup label="Release notes · more than five items, folded">
        <ReleaseNotes notes={LONG_NOTES} sourceUrl={SAMPLE_RELEASE.sourceUrl} />
      </GuideGroup>
      <GuideGroup label="Update available">
        <UpdateDialog
          release={SAMPLE_RELEASE}
          installedVersion="0.2.0"
          presentation="inline"
          onInstall={() => Promise.resolve()}
          onLater={quiet}
          onSkip={quiet}
        />
      </GuideGroup>
      <GuideGroup label="Going back over a migration">
        <InstallDialog
          release={SAMPLE_OLDER_RELEASE}
          presentation="inline"
          plan={RESTORING_PLAN}
          loadPlan={() => Promise.resolve(RESTORING_PLAN)}
          install={() => Promise.resolve(RUNNING_OPERATION)}
          onStarted={quiet}
          onClose={quiet}
        />
      </GuideGroup>
      <GuideGroup label="Progress, then the result">
        <div className={styles["row"]}>
          <OperationProgress
            operation={RUNNING_OPERATION}
            reconnecting
            presentation="inline"
            now={NOW}
            onDetails={quiet}
            onReload={quiet}
            onClose={quiet}
          />
          <OperationProgress
            operation={SUCCEEDED_OPERATION}
            reconnecting={false}
            presentation="inline"
            onDetails={quiet}
            onReload={quiet}
            onClose={quiet}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Shown once after a night">
        <div className={styles["row"]}>
          <NoticeDialog
            operation={{ ...SUCCEEDED_OPERATION, trigger: "automatic" }}
            release={SAMPLE_RELEASE}
            presentation="inline"
            onDetails={quiet}
            onClose={quiet}
          />
          <NoticeDialog
            operation={ROLLED_BACK_OPERATION}
            release={SAMPLE_RELEASE}
            presentation="inline"
            onDetails={quiet}
            onClose={quiet}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="System status with problems">
        <SystemStatusView
          status={STATUS_WITH_PROBLEMS}
          now={new Date("2026-12-02T08:16:00.000Z")}
        />
      </GuideGroup>
    </GuideSection>
  );
}
