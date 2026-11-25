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
} from "../../ui";
import { SettingsTabs, type SettingsTabKey } from "../settings/SettingsTabs";
import { InstallDialog } from "./InstallDialog";
import { OperationDetailDialog } from "./OperationDetailDialog";
import { PasswordStep, errorText } from "./PasswordStep";
import { ReleaseNotes } from "./ReleaseNotes";
import { useWatchOperation } from "./UpdatesProvider";
import {
  STATE_WORDS,
  historyLine,
  historyWhen,
  releaseAction,
  releaseDate,
  releaseRefusalText,
  releasesStateText,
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

const RELATION_WORDS = {
  newer: "Newer",
  installed: "Installed",
  older: "Older",
} as const;

function ReleaseRow({
  release,
  canInstall,
  onInstall,
}: {
  release: Release;
  canInstall: boolean;
  onInstall: () => void;
}): ReactElement {
  const action = releaseAction(release);
  const refusal = releaseRefusalText(release);
  return (
    <li className={styles["release"]}>
      <div className={styles["releaseHead"]}>
        <span className={styles["releaseVersion"]}>{release.version}</span>
        <span className={styles["meta"]}>
          <span className={styles["chip"]} data-tone={release.relation}>
            {RELATION_WORDS[release.relation]}
          </span>
          {release.prerelease && (
            <span className={styles["chip"]}>Pre-release</span>
          )}
        </span>
        <span className={styles["meta"]}>{releaseDate(release)}</span>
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
  const [pending, setPending] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Section
      title="Automatic updates"
      description="When on, LifeOS installs each new full release at night, after the daily backup. A version that failed is never tried again by itself."
    >
      <div className={styles["form"]}>
        <Switch
          label="Install new versions automatically"
          checked={pending ?? updates.automatic}
          onChange={(checked) => {
            setPending(checked === updates.automatic ? null : checked);
            setError(null);
          }}
        />
      </div>
      {pending !== null && (
        <PasswordStep
          label="Files password"
          confirmLabel={
            pending ? "Turn automatic updates on" : "Turn automatic updates off"
          }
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
                setError(errorText(failure));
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
        setError(errorText(failure));
        setBusy(false);
      },
    );
  };
  const confirmLabel =
    change?.kind === "releases"
      ? "Save the releases token"
      : change?.kind === "remove-releases"
        ? "Remove the releases token"
        : "Save the expiry date";
  return (
    <Section
      title="Tokens"
      description="The releases token reads the published versions; it is kept on the server and never shown again. The registry token stays on the server; enter its expiry date to be warned 30 days before."
    >
      <div className={styles["form"]}>
        <span className={styles["meta"]}>
          <StatusMark
            state={releasesToken.set ? "ok" : "unknown"}
            label={
              releasesToken.set ? "Releases token set" : "No releases token"
            }
          />
          {releasesToken.expiresOn !== null && (
            <span>Expires on {releasesToken.expiresOn}</span>
          )}
        </span>
        <PasswordField
          label={
            releasesToken.set ? "Replace the releases token" : "Releases token"
          }
          value={token}
          purpose="new"
          hint="A fine-grained token that starts with github_pat_ (docs/operations/github-setup.md, step 8)."
          onChange={setToken}
        />
        <div className={styles["formRow"]}>
          <Button
            disabled={token.trim() === ""}
            onClick={() => {
              setChange({ kind: "releases", token: token.trim() });
            }}
          >
            Save the token
          </Button>
          {releasesToken.set && (
            <Button
              variant="danger"
              onClick={() => {
                setChange({ kind: "remove-releases" });
              }}
            >
              Remove it
            </Button>
          )}
        </div>
        <TextField
          label="Registry token expires on"
          type="date"
          width="md"
          value={expiry}
          hint={
            updates.registryTokenExpiresOn === null
              ? "Not entered yet."
              : `Entered: ${updates.registryTokenExpiresOn}.`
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
            Save the date
          </Button>
          {updates.registryTokenExpiresOn !== null && (
            <Button
              onClick={() => {
                setExpiry("");
                setChange({ kind: "registry", expiresOn: null });
              }}
            >
              Forget the date
            </Button>
          )}
        </div>
        {change !== null && (
          <PasswordStep
            label="Files password"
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
    updates === undefined ? null : releasesStateText(updates.releasesState);
  const updaterNote = updates === undefined ? null : updaterStatusText(updates);
  const canInstall =
    updates?.updaterStatus === "reachable" && updates.operation === null;
  const operations = history.data?.operations ?? [];

  return (
    <div className={styles["page"]}>
      <PageHeader title="Settings" />
      <SettingsTabs current="versions" onTab={onTab} />
      {updates === undefined ? (
        <p className={styles["note"]}>
          {state.isError
            ? "The server did not answer. Try again later."
            : "Loading…"}
        </p>
      ) : (
        <>
          <Section title="Installed version">
            <div className={styles["installed"]}>
              <span className={styles["installedVersion"]}>
                {updates.installedVersion}
              </span>
              {updates.lastOperation !== null && (
                <span className={styles["meta"]}>
                  Last change: {historyLine(updates.lastOperation)},{" "}
                  {STATE_WORDS[updates.lastOperation.state].toLowerCase()}
                </span>
              )}
            </div>
            {updaterNote !== null && <AlertBanner message={updaterNote} />}
          </Section>
          <Section
            title="Versions"
            description="Every published version, newest first. Install a newer one, or go back to an older one."
          >
            <div className={styles["form"]}>
              <Switch
                label="Show pre-releases"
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
                {hidden === 1
                  ? "1 pre-release is hidden."
                  : `${String(hidden)} pre-releases are hidden.`}
              </p>
            )}
          </Section>
          <AutomaticUpdates updates={updates} actions={actions} />
          <Section
            title="History"
            description="Every update and rollback, newest first."
          >
            {operations.length === 0 ? (
              <p className={styles["note"]}>No update or rollback yet.</p>
            ) : (
              <ul className={styles["history"]}>
                {operations.map((operation) => (
                  <li key={operation.id} className={styles["historyItem"]}>
                    <span className={styles["historyText"]}>
                      <span className={styles["historyTitle"]}>
                        {operation.fromVersion} → {operation.toVersion}
                      </span>
                      <span className={styles["historyLine"]}>
                        {historyWhen(operation)}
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
                        label={STATE_WORDS[operation.state]}
                      />
                      <Button
                        onClick={() => {
                          onSelectOperation(operation.id);
                        }}
                      >
                        Details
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
