import { useCallback, useState } from "react";
import { fieldIssuesOf, isCatalogUnavailable } from "../../data";

export const CATALOG_UNREACHABLE = "The catalog can't be reached right now.";

const FIELD_NAMES: Readonly<Record<string, string>> = {
  page: "The page",
  pageCount: "The page count",
  day: "The day",
  date: "The day",
  episodeId: "The episode",
  title: "The title",
  authors: "The authors",
};

export function learningErrorMessage(error: unknown, failure: string): string {
  if (isCatalogUnavailable(error)) {
    return `${failure} ${CATALOG_UNREACHABLE}`;
  }
  const [issue] = fieldIssuesOf(error);
  if (issue === undefined) {
    return failure;
  }
  const subject = FIELD_NAMES[issue.path.split(".")[0] ?? ""];
  return subject === undefined
    ? failure
    : `${subject} ${issue.message.replace(/^there is/, "has")}.`;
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
        setError(learningErrorMessage(caught, failure));
        return false;
      } finally {
        setPending(false);
      }
    },
    [],
  );

  const reset = useCallback((): void => {
    setError(null);
  }, []);

  return { pending, error, run, reset };
}
