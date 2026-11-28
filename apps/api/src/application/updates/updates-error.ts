export type UpdatesRefusal =
  | "update_in_progress"
  | "updater_unavailable"
  | "update_refused"
  | "releases_unavailable"
  | "reset_refused";

export const UPDATER_NOT_CONFIGURED_MESSAGE =
  "This LifeOS runs without its updater, so versions are installed from the command line (see the runbook).";
export const UPDATER_UNREACHABLE_MESSAGE =
  "The updater does not answer. System status says what to do.";

export class UpdatesError extends Error {
  readonly refusal: UpdatesRefusal;

  constructor(refusal: UpdatesRefusal, message: string) {
    super(message);
    this.name = "UpdatesError";
    this.refusal = refusal;
  }
}

export function isUpdatesError(error: unknown): error is UpdatesError {
  return error instanceof UpdatesError;
}
