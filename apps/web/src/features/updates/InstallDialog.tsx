import type { Operation, PlanResponse, Release } from "@lifeos/contracts";
import { useEffect, useState, type ReactElement } from "react";
import {
  AlertBanner,
  Button,
  Dialog,
  type DialogPresentation,
  useWording,
} from "../../ui";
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
  const wording = useWording();
  const { common, updates } = wording.messages;
  const words = updates.dialogs;
  const [plan, setPlan] = useState<PlanResponse | null>(givenPlan ?? null);
  const [planFailure, setPlanFailure] = useState<{
    readonly error: unknown;
  } | null>(null);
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
          setPlanFailure({ error: failure });
        }
      },
    );
    return () => {
      current = false;
    };
  }, [givenPlan, loadPlan, release.version]);

  const planError =
    planFailure === null ? null : errorText(planFailure.error, wording);
  const warning = plan === null ? null : restoreWarning(plan, wording);
  const note = plan === null ? null : planNote(plan, wording);
  const confirm = (password: string): void => {
    if (plan === null) {
      return;
    }
    setBusy(true);
    setError(null);
    install(password, plan.restore?.name ?? null).then(
      onStarted,
      (failure: unknown) => {
        setError(errorText(failure, wording));
        setBusy(false);
      },
    );
  };

  return (
    <Dialog
      title={
        going
          ? words.goBackToLifeOs(release.version)
          : words.installLifeOs(release.version)
      }
      overline={words.published(releaseDate(release, wording))}
      presentation={presentation}
      onClose={onClose}
      footer={
        plan?.refusal === null ? undefined : (
          <Button onClick={onClose}>{common.close}</Button>
        )
      }
    >
      {planError !== null && <p className={styles["error"]}>{planError}</p>}
      {plan === null && planError === null && (
        <p className={styles["note"]}>{words.lookingAtPlan}</p>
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
          label={updates.filesPassword}
          confirmLabel={
            warning === null
              ? going
                ? updates.goBackTo(release.version)
                : updates.install(release.version)
              : words.restoreAndGoBack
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
