export interface LogOutingState {
  readonly logOuting: true;
}

export function logOutingState(): LogOutingState {
  return { logOuting: true };
}

export function asksToLogOuting(state: unknown): boolean {
  return (
    typeof state === "object" &&
    state !== null &&
    (state as Partial<LogOutingState>).logOuting === true
  );
}
