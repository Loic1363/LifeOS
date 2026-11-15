import type { SeriesSearchResult } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  isSearchable,
  useLearningActions,
  useSeriesSearch,
  type ServerState,
} from "../../data";
import { SearchCombobox, type SearchOption, type SearchState } from "../../ui";
import { seriesCaption } from "./library-view";
import styles from "./learning.module.css";
import { useDebouncedValue } from "./use-debounced-value";
import { useLearningAction } from "./use-learning-action";

export interface SeriesSearchProps {
  onAdded: (seriesId: number) => void;
}

export const SERIES_SEARCH_FAILED = "The series catalog can't be reached.";
export const ALREADY_IN_LIBRARY = "In your library";

export function searchStateOf(
  typed: string,
  settled: string,
  search: Pick<ServerState<unknown>, "isError" | "isFetching" | "data">,
): SearchState {
  if (!isSearchable(typed)) {
    return "idle";
  }
  if (typed.trim() !== settled.trim() || search.isFetching) {
    return "searching";
  }
  if (search.isError) {
    return "failed";
  }
  return search.data === undefined ? "searching" : "found";
}

function toOption(result: SeriesSearchResult): SearchOption {
  return {
    key: String(result.tvmazeId),
    title: result.name,
    detail: seriesCaption(result),
    ...(result.added ? { note: ALREADY_IN_LIBRARY, disabled: true } : {}),
  };
}

export function SeriesSearch({ onAdded }: SeriesSearchProps): ReactElement {
  const [text, setText] = useState("");
  const settled = useDebouncedValue(text);
  const search = useSeriesSearch(settled);
  const actions = useLearningActions();
  const adding = useLearningAction();

  const add = (key: string): void => {
    if (adding.pending) {
      return;
    }
    void adding.run(async () => {
      const added = await actions.addSeries(Number(key));
      setText("");
      onAdded(added.id);
    }, "The series couldn't be added.");
  };

  return (
    <div className={styles["search"]}>
      <SearchCombobox
        label="Search a series to add"
        placeholder="Search a series to add"
        value={text}
        state={searchStateOf(text, settled, search)}
        options={(search.data?.results ?? []).map(toOption)}
        emptyMessage="No series found. TVmaze matches whole words, so type the full name."
        failureMessage={SERIES_SEARCH_FAILED}
        onChange={(value) => {
          adding.reset();
          setText(value);
        }}
        onSelect={add}
        onRetry={() => {
          void search.refetch();
        }}
      />
      {adding.pending && (
        <p className={styles["searchNote"]} role="status">
          Adding the series with its episodes…
        </p>
      )}
      {adding.error !== null && (
        <p className={styles["searchError"]} role="alert">
          {adding.error}
        </p>
      )}
    </div>
  );
}
