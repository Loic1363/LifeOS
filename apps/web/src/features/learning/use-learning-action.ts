import { useCallback, useState } from "react";
import { fieldIssuesOf, isCatalogUnavailable } from "../../data";
import type { Wording } from "../../style";
import { useWording } from "../../ui";

export function learningErrorMessage(
  error: unknown,
  failure: string,
  { messages }: Wording,
): string {
  const { catalogUnreachable, refused } = messages.entry.learning;
  const refusals: Readonly<Record<string, (reason: string) => string>> =
    refused;
  if (isCatalogUnavailable(error)) {
    return catalogUnreachable(failure);
  }
  const [issue] = fieldIssuesOf(error);
  if (issue === undefined) {
    return failure;
  }
  const refusalOf = refusals[issue.path.split(".")[0] ?? ""];
  return refusalOf === undefined ? failure : refusalOf(issue.message);
}

export interface LearningAction {
  readonly pending: boolean;
  readonly error: string | null;
  readonly run: (
    action: () => Promise<unknown>,
    failure: string,
  ) => Promise<boolean>;
  readonly reset: () => void;
}

export function useLearningAction(): LearningAction {
  const wording = useWording();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (
      action: () => Promise<unknown>,
      failure: string,
    ): Promise<boolean> => {
      setPending(true);
      setError(null);
      try {
        await action();
        return true;
      } catch (caught) {
        setError(learningErrorMessage(caught, failure, wording));
        return false;
      } finally {
        setPending(false);
      }
    },
    [wording],
  );

  const reset = useCallback((): void => {
    setError(null);
  }, []);

  return { pending, error, run, reset };
}
