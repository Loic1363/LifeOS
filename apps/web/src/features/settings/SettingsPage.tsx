import { useId, type ReactElement, type ReactNode } from "react";
import {
  useAbout,
  useFilesLock,
  useGarminSync,
  useGoals,
  useProfile,
} from "../../data";
import { AlertBanner, Button, ChoiceCards, PageHeader } from "../../ui";
import { syncView } from "../garmin/sync-view";
import { useNow } from "../garmin/use-now";
import { draftOfGoals } from "../goals/goals-draft";
import { goalSummaries } from "../goals/goals-summaries";
import { ageText } from "../profile/profile-draft";
import { aboutRows, backupWarning } from "./about-view";
import { driveText, passwordText, sessionText } from "./files-password-draft";
import { FilesPasswordForm } from "./FilesPasswordForm";
import { FreshStartSection } from "./FreshStartSection";
import {
  SYNC_NOW,
  canSyncNow,
  connectionText,
  keyExpiryText,
  syncIntervalText,
} from "./garmin-settings-view";
import styles from "./settings.module.css";
import { SettingsTabs, type SettingsTabKey } from "./SettingsTabs";
import { useAppearanceChoosers } from "./appearance-choosers";
import { useStyleChoice } from "./StyleChoiceProvider";
import { useThemeChoice } from "./ThemeChoiceProvider";

export interface SettingsPageProps {
  onEditGoals: () => void;
  onEditProfile: () => void;
  onTab: (key: SettingsTabKey) => void;
}

interface SectionProps {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}

interface Row {
  readonly label: string;
  readonly value: string;
  readonly title?: string;
}

const NO_BIRTH_DATE = "No birth date set";
const LOADING = "Loading…";

function Section({
  title,
  description,
  action,
  children,
}: SectionProps): ReactElement {
  const titleId = useId();
  return (
    <section className={styles["section"]} aria-labelledby={titleId}>
      <header className={styles["sectionHead"]}>
        <div className={styles["sectionText"]}>
          <h2 id={titleId} className={styles["sectionTitle"]}>
            {title}
          </h2>
          <p className={styles["sectionDescription"]}>{description}</p>
        </div>
        {action !== undefined && (
          <div className={styles["sectionAction"]}>{action}</div>
        )}
      </header>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: readonly Row[] }): ReactElement {
  return (
    <dl className={styles["rows"]}>
      {rows.map((row) => (
        <div key={row.label} className={styles["row"]}>
          <dt className={styles["rowLabel"]}>{row.label}</dt>
          <dd className={styles["rowValue"]} title={row.title}>
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Appearance(): ReactElement {
  const { theme, missingThemeId, error: themeError } = useThemeChoice();
  const {
    interfaceStyle,
    missingStyleId,
    error: styleError,
  } = useStyleChoice();
  const choosers = useAppearanceChoosers();
  return (
    <Section
      title="Appearance"
      description="The theme changes the colors and the style changes the arrangement of the interface, on every device."
    >
      {[choosers.theme, choosers.style].map((chooser) => (
        <div key={chooser.key} className={styles["choice"]}>
          <h3 className={styles["choiceTitle"]}>{chooser.label}</h3>
          <ChoiceCards
            label={chooser.label}
            options={chooser.options}
            value={chooser.value}
            onChoose={chooser.onChoose}
          />
        </div>
      ))}
      {missingThemeId !== null && (
        <p className={styles["note"]}>
          The stored theme “{missingThemeId}” is not installed here, so{" "}
          {theme.label} is shown.
        </p>
      )}
      {missingStyleId !== null && (
        <p className={styles["note"]}>
          The stored style “{missingStyleId}” is not installed here, so{" "}
          {interfaceStyle.label} is shown.
        </p>
      )}
      {[themeError, styleError].map(
        (error) =>
          error !== null && (
            <p key={error} className={styles["error"]} role="alert">
              {error}
            </p>
          ),
      )}
    </Section>
  );
}

function Goals({ onEditGoals }: { onEditGoals: () => void }): ReactElement {
  const goals = useGoals().data;
  const summaries =
    goals === undefined ? undefined : goalSummaries(draftOfGoals(goals));
  const rows: readonly Row[] =
    summaries === undefined
      ? []
      : [
          { label: "Alcohol", value: summaries.alcohol },
          { label: "Running", value: summaries.running },
          { label: "Gym", value: summaries.gym },
          { label: "Learning", value: summaries.learning },
          { label: "Social", value: summaries.social },
          { label: "Weight plan", value: summaries.plan },
          { label: "Weekly weight change", value: summaries.weeklyChange },
        ];
  return (
    <Section
      title="Goals"
      description="The weekly targets and the weight plan behind the score."
      action={<Button onClick={onEditGoals}>Edit goals</Button>}
    >
      {summaries === undefined ? (
        <p className={styles["note"]}>{LOADING}</p>
      ) : (
        <Rows rows={rows} />
      )}
    </Section>
  );
}

function Garmin(): ReactElement {
  const control = useGarminSync();
  const now = useNow();
  const status = control.status.data;
  const view = syncView({
    status,
    statusFailed: control.status.isError,
    starting: control.starting,
    startFailed: control.startFailed,
    now,
  });
  const expiry = keyExpiryText(status);
  const rows: readonly Row[] = [
    { label: "Connection", value: connectionText(status) },
    ...(expiry === null ? [] : [{ label: "Key", value: expiry }]),
    { label: "Last sync", value: view.status },
    ...(status === undefined
      ? []
      : [
          {
            label: "Automatic sync",
            value: syncIntervalText(status.syncIntervalMinutes),
          },
        ]),
  ];
  return (
    <Section
      title="Garmin"
      description="The key and the sync interval are set on the server and shown here as configured."
      action={
        <Button
          disabled={!canSyncNow(status) || control.starting}
          onClick={control.start}
        >
          {SYNC_NOW}
        </Button>
      }
    >
      <Rows rows={rows} />
    </Section>
  );
}

function Profile({
  onEditProfile,
}: {
  onEditProfile: () => void;
}): ReactElement {
  const profile = useProfile().data;
  return (
    <Section
      title="Profile"
      description="Your name and photo in the top bar, and the birth date behind the birthday achievement."
      action={<Button onClick={onEditProfile}>Edit profile</Button>}
    >
      {profile === undefined ? (
        <p className={styles["note"]}>{LOADING}</p>
      ) : (
        <div className={styles["profile"]}>
          {profile.photoUrl === null ? (
            <span className={styles["avatar"]} aria-hidden="true">
              {profile.displayName.trim().charAt(0).toUpperCase()}
            </span>
          ) : (
            <img className={styles["photo"]} src={profile.photoUrl} alt="" />
          )}
          <div className={styles["profileText"]}>
            <span className={styles["profileName"]}>{profile.displayName}</span>
            <span className={styles["note"]}>
              {ageText(profile.age) ?? NO_BIRTH_DATE}
            </span>
          </div>
        </div>
      )}
    </Section>
  );
}

function Files(): ReactElement {
  const status = useFilesLock().data;
  return (
    <Section
      title="Files"
      description="The password that opens Files. The password of the drive itself stays in the operating system of the server."
    >
      {status === undefined ? (
        <p className={styles["note"]}>{LOADING}</p>
      ) : (
        <>
          <Rows
            rows={[
              { label: "Drive", value: driveText(status) },
              { label: "Password", value: passwordText(status) },
              { label: "Session", value: sessionText(status) },
            ]}
          />
          <FilesPasswordForm status={status} />
        </>
      )}
    </Section>
  );
}

const ABOUT_UNAVAILABLE = "The server did not answer. Try again later.";

function About(): ReactElement {
  const about = useAbout();
  const warning = about.data === undefined ? null : backupWarning(about.data);
  return (
    <Section
      title="About"
      description="The version running on the server, its database and its backups."
    >
      {about.data === undefined ? (
        <p className={styles["note"]}>
          {about.isError ? ABOUT_UNAVAILABLE : LOADING}
        </p>
      ) : (
        <>
          {warning !== null && <AlertBanner message={warning} />}
          <Rows rows={aboutRows(about.data)} />
        </>
      )}
    </Section>
  );
}

export function SettingsPage({
  onEditGoals,
  onEditProfile,
  onTab,
}: SettingsPageProps): ReactElement {
  return (
    <div className={styles["page"]}>
      <PageHeader title="Settings" />
      <SettingsTabs current="general" onTab={onTab} />
      <Appearance />
      <Profile onEditProfile={onEditProfile} />
      <Goals onEditGoals={onEditGoals} />
      <Garmin />
      <Files />
      <About />
      <FreshStartSection />
    </div>
  );
}
