import type { ReactElement } from "react";
import {
  useAbout,
  useFilesLock,
  useGarminSync,
  useGoals,
  useProfile,
} from "../../data";
import {
  AlertBanner,
  Button,
  ChoiceCards,
  PageHeader,
  useWording,
} from "../../ui";
import { syncView } from "../garmin/sync-view";
import { useNow } from "../garmin/use-now";
import { draftOfGoals } from "../goals/goals-draft";
import { goalSummaries } from "../goals/goals-summaries";
import { ageText } from "../profile/profile-draft";
import { aboutRows, backupWarning } from "./about-view";
import { driveText, passwordText, sessionText } from "./files-password-draft";
import { DrinksLayoutChoice } from "./DrinksLayoutChoice";
import { FilesPasswordForm } from "./FilesPasswordForm";
import { FreshStartSection } from "./FreshStartSection";
import {
  canSyncNow,
  connectionText,
  keyExpiryText,
  syncIntervalText,
} from "./garmin-settings-view";
import { LanguageSection } from "./LanguageSection";
import styles from "./settings.module.css";
import { SettingsSection } from "./SettingsSection";
import { SettingsTabs, type SettingsTabKey } from "./SettingsTabs";
import { StatisticsStartSection } from "./StatisticsStartSection";
import { themeName, useAppearanceChoosers } from "./appearance-choosers";
import { useStyleChoice } from "./StyleChoiceProvider";
import { useThemeChoice } from "./ThemeChoiceProvider";

export interface SettingsPageProps {
  onEditGoals: () => void;
  onEditProfile: () => void;
  onTab: (key: SettingsTabKey) => void;
}

interface Row {
  readonly label: string;
  readonly value: string;
  readonly title?: string;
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

const STYLE_WITH_DRINKS_LAYOUTS = "studio";

function Appearance(): ReactElement {
  const words = useWording().messages.settings.appearance;
  const { theme, missingThemeId, error: themeError } = useThemeChoice();
  const {
    interfaceStyle,
    missingStyleId,
    error: styleError,
  } = useStyleChoice();
  const choosers = useAppearanceChoosers();
  return (
    <SettingsSection title={words.title} description={words.description}>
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
      {interfaceStyle.id === STYLE_WITH_DRINKS_LAYOUTS && (
        <DrinksLayoutChoice />
      )}
      {missingThemeId !== null && (
        <p className={styles["note"]}>
          {words.missingTheme(
            missingThemeId,
            themeName(theme, words.themeNames),
          )}
        </p>
      )}
      {missingStyleId !== null && (
        <p className={styles["note"]}>
          {words.missingStyle(missingStyleId, interfaceStyle.label)}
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
    </SettingsSection>
  );
}

function Goals({ onEditGoals }: { onEditGoals: () => void }): ReactElement {
  const wording = useWording();
  const { common, goals: names, settings } = wording.messages;
  const goals = useGoals().data;
  const summaries =
    goals === undefined
      ? undefined
      : goalSummaries(draftOfGoals(goals, wording), wording);
  const rows: readonly Row[] =
    summaries === undefined
      ? []
      : [
          { label: names.alcohol, value: summaries.alcohol },
          { label: names.running, value: summaries.running },
          { label: names.gym, value: summaries.gym },
          { label: names.learning, value: summaries.learning },
          { label: names.social, value: summaries.social },
          { label: names.weightPlan, value: summaries.plan },
          { label: names.weeklyWeightChange, value: summaries.weeklyChange },
        ];
  return (
    <SettingsSection
      title={settings.goals.title}
      description={settings.goals.description}
      action={<Button onClick={onEditGoals}>{settings.goals.edit}</Button>}
    >
      {summaries === undefined ? (
        <p className={styles["note"]}>{common.loading}</p>
      ) : (
        <Rows rows={rows} />
      )}
    </SettingsSection>
  );
}

function Garmin(): ReactElement {
  const wording = useWording();
  const { settings: words, syncNow } = wording.messages.garmin;
  const control = useGarminSync();
  const now = useNow();
  const status = control.status.data;
  const view = syncView(
    {
      status,
      statusFailed: control.status.isError,
      starting: control.starting,
      startFailed: control.startFailed,
      now,
    },
    wording,
  );
  const expiry = keyExpiryText(status, wording);
  const rows: readonly Row[] = [
    { label: words.connection, value: connectionText(status, wording) },
    ...(expiry === null ? [] : [{ label: words.key, value: expiry }]),
    { label: words.lastSync, value: view.status },
    ...(status === undefined
      ? []
      : [
          {
            label: words.automaticSync,
            value: syncIntervalText(status.syncIntervalMinutes, wording),
          },
        ]),
  ];
  return (
    <SettingsSection
      title={words.title}
      description={words.description}
      action={
        <Button
          disabled={!canSyncNow(status) || control.starting}
          onClick={control.start}
        >
          {syncNow}
        </Button>
      }
    >
      <Rows rows={rows} />
    </SettingsSection>
  );
}

function Profile({
  onEditProfile,
}: {
  onEditProfile: () => void;
}): ReactElement {
  const wording = useWording();
  const { common, settings } = wording.messages;
  const profile = useProfile().data;
  return (
    <SettingsSection
      title={settings.profile.title}
      description={settings.profile.description}
      action={<Button onClick={onEditProfile}>{settings.profile.edit}</Button>}
    >
      {profile === undefined ? (
        <p className={styles["note"]}>{common.loading}</p>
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
              {ageText(profile.age, wording) ?? settings.profile.noBirthDate}
            </span>
          </div>
        </div>
      )}
    </SettingsSection>
  );
}

function Files(): ReactElement {
  const wording = useWording();
  const { common, settings } = wording.messages;
  const status = useFilesLock().data;
  return (
    <SettingsSection
      title={settings.files.title}
      description={settings.files.description}
    >
      {status === undefined ? (
        <p className={styles["note"]}>{common.loading}</p>
      ) : (
        <>
          <Rows
            rows={[
              {
                label: settings.files.drive,
                value: driveText(status, wording),
              },
              {
                label: settings.files.password,
                value: passwordText(status, wording),
              },
              {
                label: settings.files.session,
                value: sessionText(status, wording),
              },
            ]}
          />
          <FilesPasswordForm status={status} />
        </>
      )}
    </SettingsSection>
  );
}

function About(): ReactElement {
  const wording = useWording();
  const { common, settings } = wording.messages;
  const about = useAbout();
  const warning =
    about.data === undefined ? null : backupWarning(about.data, wording);
  return (
    <SettingsSection
      title={settings.about.title}
      description={settings.about.description}
    >
      {about.data === undefined ? (
        <p className={styles["note"]}>
          {about.isError ? common.serverSilent : common.loading}
        </p>
      ) : (
        <>
          {warning !== null && <AlertBanner message={warning} />}
          <Rows rows={aboutRows(about.data, wording)} />
        </>
      )}
    </SettingsSection>
  );
}

export function SettingsPage({
  onEditGoals,
  onEditProfile,
  onTab,
}: SettingsPageProps): ReactElement {
  return (
    <div className={styles["page"]}>
      <PageHeader title={useWording().messages.settings.title} />
      <SettingsTabs current="general" onTab={onTab} />
      <Appearance />
      <LanguageSection />
      <Profile onEditProfile={onEditProfile} />
      <Goals onEditGoals={onEditGoals} />
      <StatisticsStartSection />
      <Garmin />
      <Files />
      <About />
      <FreshStartSection />
    </div>
  );
}
