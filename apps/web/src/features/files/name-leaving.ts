export type LeavingOutcome =
  | { readonly kind: "save"; readonly name: string }
  | { readonly kind: "give-up" };

const GIVE_UP: LeavingOutcome = { kind: "give-up" };

export function outcomeOfLeaving(
  typed: string,
  initialName: string,
  lastSubmitted: string | null,
): LeavingOutcome {
  const name = typed.trim();
  if (name === "" || name === initialName || name === lastSubmitted) {
    return GIVE_UP;
  }
  return { kind: "save", name };
}
