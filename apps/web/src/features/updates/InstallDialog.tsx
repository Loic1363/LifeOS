import type { Operation, PlanResponse, Release } from "@lifeos/contracts";
import { useEffect, useState, type ReactElement } from "react";
import { AlertBanner, Button, Dialog, type DialogPresentation } from "../../ui";
import { PasswordStep, errorText } from "./PasswordStep";
import { ReleaseNotes } from "./ReleaseNotes";
import { planNote, releaseDate, restoreWarning } from "./updates-view";
import styles from "./updates.module.css";

export interface InstallDialogProps {
  release: Release;
  presentation?: DialogPresentation;
  plan?: PlanResponse;
  loadPlan: (version: string) => Promise<PlanResponse>;
  install: (
    password: string,
    acceptedRestore: string | null,
  ) => Promise<Operation>;
  onStarted: (operation: Operation) => void;
  onClose: () => void;
}

export function InstallDialog({
  release,
  presentation = "modal",
  plan: givenPlan,
  loadPlan,
  install,
  onStarted,
  onClose,
}: InstallDialogProps): ReactElement {
  const [plan, setPlan] = useState<PlanResponse | null>(givenPlan ?? null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const going = release.relation === "older";

  useEffect(() => {
    if (givenPlan !== undefined) {
      return;
    }
    let current = true;
    loadPlan(release.version).then(
      (answer) => {
        if (current) {
          setPlan(answer);
        }
      },
      (failure: unknown) => {
        if (current) {
          setPlanError(errorText(failure));
        }
      },
    );
    return () => {
      current = false;
    };
  }, [givenPlan, loadPlan, release.version]);

  const warning = plan === null ? null : restoreWarning(plan);
  const note = plan === null ? null : planNote(plan);
  const confirm = (password: string): void => {
    if (plan === null) {
      return;
    }
    setBusy(true);
    setError(null);
    install(password, plan.restore?.name ?? null).then(
      onStarted,
      (failure: unknown) => {
        setError(errorText(failure));
        setBusy(false);
      },
    );
  };

  return (
    <Dialog
      title={
        going
          ? `Go back to LifeOS ${release.version}`
          : `Install LifeOS ${release.version}`
      }
      overline={`Published ${releaseDate(release)}`}
      presentation={presentation}
      onClose={onClose}
      footer={
        plan?.refusal === null ? undefined : (
          <Button onClick={onClose}>Close</Button>
        )
      }
    >
      {planError !== null && <p className={styles["error"]}>{planError}</p>}
      {plan === null && planError === null && (
        <p className={styles["note"]}>
          Looking at what this installation involves…
        </p>
      )}
      {warning !== null && <AlertBanner message={warning} />}
      {note !== null && note !== "" && <p className={styles["note"]}>{note}</p>}
      <ReleaseNotes
        notes={release.notes}
        sourceUrl={release.sourceUrl}
        scroll
      />
      {plan !== null && plan.refusal === null && (
        <PasswordStep
          label="Files password"
          confirmLabel={
            warning === null
              ? going
                ? `Go back to ${release.version}`
                : `Install ${release.version}`
              : "Restore the backup and go back"
          }
          danger={warning !== null}
          busy={busy}
          error={error}
          onConfirm={confirm}
          onCancel={onClose}
        />
      )}
    </Dialog>
  );
}
