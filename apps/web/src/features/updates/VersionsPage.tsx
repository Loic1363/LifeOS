import type { Release, UpdatesResponse } from "@lifeos/contracts";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  useOperationDetail,
  useOperationHistory,
  useUpdateActions,
  useUpdates,
  type UpdateActions,
} from "../../data";
import {
  AlertBanner,
  Button,
  PageHeader,
  PasswordField,
  StatusMark,
  Switch,
  TextField,
  useWording,
} from "../../ui";
import { SettingsTabs, type SettingsTabKey } from "../settings/SettingsTabs";
import { InstallDialog } from "./InstallDialog";
import { OperationDetailDialog } from "./OperationDetailDialog";
import { PasswordStep, errorText } from "./PasswordStep";
import { ReleaseNotes } from "./ReleaseNotes";
import { useWatchOperation } from "./UpdatesProvider";
import {
  historyLine,
  historyTitle,
  historyWhen,
  releaseAction,
  releaseDate,
  releaseRefusalText,
  releasesStateText,
  stateWord,
  updaterStatusText,
} from "./updates-view";
import styles from "./updates.module.css";

export const SHOW_PRERELEASES_KEY = "lifeos.updates.show-prereleases";

export interface VersionsPageProps {
  selectedOperation: string | null;
  onSelectOperation: (id: string | null) => void;
  onTab: (key: SettingsTabKey) => void;
}

interface SectionProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}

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
          {description !== undefined && (
            <p className={styles["sectionDescription"]}>{description}</p>
          )}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function readShowPrereleases(): boolean {
  try {
    return localStorage.getItem(SHOW_PRERELEASES_KEY) === "1";
  } catch {
    return false;
  }
}

function keepShowPrereleases(value: boolean): void {
  try {
    localStorage.setItem(SHOW_PRERELEASES_KEY, value ? "1" : "0");
  } catch {
    return;
  }
}

function ReleaseRow({
  release,
  canInstall,
  onInstall,
}: {
  release: Release;
  canInstall: boolean;
  onInstall: () => void;
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.updates.versions;
  const action = releaseAction(release, wording);
  const refusal = releaseRefusalText(release, wording);
  return (
    <li className={styles["release"]}>
      <div className={styles["releaseHead"]}>
        <span className={styles["releaseVersion"]}>{release.version}</span>
        <span className={styles["meta"]}>
          <span className={styles["chip"]} data-tone={release.relation}>
            {words.relations[release.relation]}
          </span>
          {release.prerelease && (
            <span className={styles["chip"]}>{words.prerelease}</span>
          )}
        </span>
        <span className={styles["meta"]}>{releaseDate(release, wording)}</span>
      </div>
      <div className={styles["releaseBody"]}>
        {release.title !== "" && (
          <p className={styles["releaseTitle"]}>{release.title}</p>
        )}
        <ReleaseNotes notes={release.notes} sourceUrl={release.sourceUrl} />
      </div>
      <div className={styles["releaseAction"]}>
        {action !== null && (
          <Button
            variant={release.relation === "newer" ? "primary" : "secondary"}
            disabled={!canInstall}
            onClick={onInstall}
          >
            {action}
          </Button>
        )}
        {refusal !== null && <span className={styles["note"]}>{refusal}</span>}
      </div>
    </li>
  );
}

function AutomaticUpdates({
  updates,
  actions,
}: {
  updates: UpdatesResponse;
  actions: UpdateActions;
}): ReactElement {
  const wording = useWording();
  const { filesPassword, versions: words } = wording.messages.updates;
  const [pending, setPending] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Section
      title={words.automaticTitle}
      description={words.automaticDescription}
    >
      <div className={styles["form"]}>
        <Switch
          label={words.automaticLabel}
          checked={pending ?? updates.automatic}
          onChange={(checked) => {
            setPending(checked === updates.automatic ? null : checked);
            setError(null);
          }}
        />
      </div>
      {pending !== null && (
        <PasswordStep
          label={filesPassword}
          confirmLabel={pending ? words.turnOn : words.turnOff}
          busy={busy}
          error={error}
          onConfirm={(password) => {
            setBusy(true);
            actions.setAutomatic(pending, password).then(
              () => {
                setPending(null);
                setBusy(false);
              },
              (failure: unknown) => {
                setError(errorText(failure, wording));
                setBusy(false);
              },
            );
          }}
          onCancel={() => {
            setPending(null);
            setError(null);
          }}
        />
      )}
    </Section>
  );
}

type TokenChange =
  | { readonly kind: "releases"; readonly token: string }
  | { readonly kind: "remove-releases" }
  | { readonly kind: "registry"; readonly expiresOn: string | null };

function Tokens({
  updates,
  actions,
}: {
  updates: UpdatesResponse;
  actions: UpdateActions;
}): ReactElement {
  const wording = useWording();
  const { filesPassword, versions: words } = wording.messages.updates;
  const [token, setToken] = useState("");
  const [expiry, setExpiry] = useState(updates.registryTokenExpiresOn ?? "");
  const [change, setChange] = useState<TokenChange | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const releasesToken = updates.releasesToken;
  const apply = (password: string): void => {
    if (change === null) {
      return;
    }
    setBusy(true);
    setError(null);
    const request =
      change.kind === "releases"
        ? actions.setReleasesToken(change.token, password)
        : change.kind === "remove-releases"
          ? actions.removeReleasesToken(password)
          : actions.setRegistryTokenExpiry(change.expiresOn, password);
    request.then(
      () => {
        setChange(null);
        setToken("");
        setBusy(false);
      },
      (failure: unknown) => {
        setError(errorText(failure, wording));
        setBusy(false);
      },
    );
  };
  const confirmLabel =
    change?.kind === "releases"
      ? words.saveReleasesToken
      : change?.kind === "remove-releases"
        ? words.removeReleasesToken
        : words.saveExpiry;
  return (
    <Section title={words.tokensTitle} description={words.tokensDescription}>
      <div className={styles["form"]}>
        <span className={styles["meta"]}>
          <StatusMark
            state={releasesToken.set ? "ok" : "unknown"}
            label={
              releasesToken.set ? words.releasesTokenSet : words.noReleasesToken
            }
          />
          {releasesToken.expiresOn !== null && (
            <span>{words.expiresOn(releasesToken.expiresOn)}</span>
          )}
        </span>
        <PasswordField
          label={
            releasesToken.set ? words.replaceReleasesToken : words.releasesToken
          }
          value={token}
          purpose="new"
          hint={words.releasesTokenHint}
          onChange={setToken}
        />
        <div className={styles["formRow"]}>
          <Button
            disabled={token.trim() === ""}
            onClick={() => {
              setChange({ kind: "releases", token: token.trim() });
            }}
          >
            {words.saveToken}
          </Button>
          {releasesToken.set && (
            <Button
              variant="danger"
              onClick={() => {
                setChange({ kind: "remove-releases" });
              }}
            >
              {words.removeToken}
            </Button>
          )}
        </div>
        <TextField
          label={words.registryExpiry}
          type="date"
          width="date"
          value={expiry}
          hint={
            updates.registryTokenExpiresOn === null
              ? words.notEntered
              : words.entered(updates.registryTokenExpiresOn)
          }
          onChange={setExpiry}
        />
        <div className={styles["formRow"]}>
          <Button
            disabled={
              expiry === "" || expiry === updates.registryTokenExpiresOn
            }
            onClick={() => {
              setChange({ kind: "registry", expiresOn: expiry });
            }}
          >
            {words.saveDate}
          </Button>
          {updates.registryTokenExpiresOn !== null && (
            <Button
              onClick={() => {
                setExpiry("");
                setChange({ kind: "registry", expiresOn: null });
              }}
            >
              {words.forgetDate}
            </Button>
          )}
        </div>
        {change !== null && (
          <PasswordStep
            label={filesPassword}
            confirmLabel={confirmLabel}
            danger={change.kind === "remove-releases"}
            busy={busy}
            error={error}
            onConfirm={apply}
            onCancel={() => {
              setChange(null);
              setError(null);
            }}
          />
        )}
      </div>
    </Section>
  );
}

export function VersionsPage({
  selectedOperation,
  onSelectOperation,
  onTab,
}: VersionsPageProps): ReactElement {
  const wording = useWording();
  const { common, settings } = wording.messages;
  const words = wording.messages.updates.versions;
  const state = useUpdates();
  const actions = useUpdateActions();
  const history = useOperationHistory();
  const detail = useOperationDetail(selectedOperation);
  const watch = useWatchOperation();
  const [showPrereleases, setShowPrereleases] = useState(readShowPrereleases);
  const [installing, setInstalling] = useState<Release | null>(null);
  const checked = useRef(false);
  const updates = state.data;

  useEffect(() => {
    if (!checked.current) {
      checked.current = true;
      actions.check().catch(() => undefined);
    }
  }, [actions]);

  const releases = (updates?.releases ?? []).filter(
    (release) =>
      showPrereleases ||
      !release.prerelease ||
      release.relation === "installed",
  );
  const hidden = (updates?.releases.length ?? 0) - releases.length;
  const releasesNote =
    updates === undefined
      ? null
      : releasesStateText(updates.releasesState, wording);
  const updaterNote =
    updates === undefined ? null : updaterStatusText(updates, wording);
  const canInstall =
    updates?.updaterStatus === "reachable" && updates.operation === null;
  const operations = history.data?.operations ?? [];

  return (
    <div className={styles["page"]}>
      <PageHeader title={settings.title} />
      <SettingsTabs current="versions" onTab={onTab} />
      {updates === undefined ? (
        <p className={styles["note"]}>
          {state.isError ? common.serverSilent : common.loading}
        </p>
      ) : (
        <>
          <Section title={words.installedTitle}>
            <div className={styles["installed"]}>
              <span className={styles["installedVersion"]}>
                {updates.installedVersion}
              </span>
              {updates.lastOperation !== null && (
                <span className={styles["meta"]}>
                  {words.lastChange(
                    historyLine(updates.lastOperation, wording),
                    stateWord(updates.lastOperation, wording),
                  )}
                </span>
              )}
            </div>
            {updaterNote !== null && <AlertBanner message={updaterNote} />}
          </Section>
          <Section title={words.title} description={words.description}>
            <div className={styles["form"]}>
              <Switch
                label={words.showPrereleases}
                checked={showPrereleases}
                onChange={(checked) => {
                  setShowPrereleases(checked);
                  keepShowPrereleases(checked);
                }}
              />
            </div>
            {releasesNote !== null && <AlertBanner message={releasesNote} />}
            {releases.length > 0 && (
              <ul className={styles["releases"]}>
                {releases.map((release) => (
                  <ReleaseRow
                    key={release.version}
                    release={release}
                    canInstall={canInstall}
                    onInstall={() => {
                      setInstalling(release);
                    }}
                  />
                ))}
              </ul>
            )}
            {hidden > 0 && (
              <p className={styles["note"]}>
                {words.hiddenPrereleases(hidden)}
              </p>
            )}
          </Section>
          <AutomaticUpdates updates={updates} actions={actions} />
          <Section
            title={words.historyTitle}
            description={words.historyDescription}
          >
            {operations.length === 0 ? (
              <p className={styles["note"]}>{words.noHistory}</p>
            ) : (
              <ul className={styles["history"]}>
                {operations.map((operation) => (
                  <li key={operation.id} className={styles["historyItem"]}>
                    <span className={styles["historyText"]}>
                      <span className={styles["historyTitle"]}>
                        {historyTitle(operation, wording)}
                      </span>
                      <span className={styles["historyLine"]}>
                        {historyWhen(operation, wording)}
                      </span>
                    </span>
                    <span className={styles["formRow"]}>
                      <StatusMark
                        state={
                          operation.state === "succeeded"
                            ? operation.failure === null
                              ? "ok"
                              : "warning"
                            : operation.state === "failed"
                              ? "problem"
                              : operation.state === "running"
                                ? "unknown"
                                : "warning"
                        }
                        label={stateWord(operation, wording)}
                      />
                      <Button
                        onClick={() => {
                          onSelectOperation(operation.id);
                        }}
                      >
                        {common.details}
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Tokens updates={updates} actions={actions} />
        </>
      )}
      {installing !== null && (
        <InstallDialog
          release={installing}
          loadPlan={actions.plan}
          install={(password, acceptedRestore) =>
            actions.install({
              version: installing.version,
              password,
              acceptedRestore,
            })
          }
          onStarted={(operation) => {
            setInstalling(null);
            watch(operation);
          }}
          onClose={() => {
            setInstalling(null);
          }}
        />
      )}
      {selectedOperation !== null && (
        <OperationDetailDialog
          detail={detail.data ?? null}
          failed={detail.isError}
          onClose={() => {
            onSelectOperation(null);
          }}
        />
      )}
    </div>
  );
}
