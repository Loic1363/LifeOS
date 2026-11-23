import { useEffect, useRef, useState, type ReactElement } from "react";
import { SearchField } from "../../ui";
import type { SearchScope } from "./files-location";

export interface SearchBoxProps {
  query: string;
  scope: SearchScope;
  onSearch: (text: string) => void;
}

export const SEARCH_PAUSE_MILLISECONDS = 300;

export const SEARCH_PLACEHOLDERS: Readonly<Record<SearchScope, string>> = {
  drive: "Search the whole drive…",
  folder: "Search this folder and below…",
};

export function SearchBox({
  query,
  scope,
  onSearch,
}: SearchBoxProps): ReactElement {
  const [text, setText] = useState(query);
  const [seenQuery, setSeenQuery] = useState(query);
  const [lastSent, setLastSent] = useState(query.trim());
  const [awaited, setAwaited] = useState<readonly string[]>([]);
  const search = useRef(onSearch);

  if (query !== seenQuery) {
    setSeenQuery(query);
    const arrived = awaited.indexOf(query);
    if (arrived === -1) {
      setAwaited([]);
      setLastSent(query);
      setText(query);
    } else {
      setAwaited(awaited.slice(arrived + 1));
    }
  }

  useEffect(() => {
    search.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    const wanted = text.trim();
    if (wanted === lastSent) {
      return;
    }
    const pause = setTimeout(() => {
      setAwaited((sent) => [...sent, wanted]);
      setLastSent(wanted);
      search.current(wanted);
    }, SEARCH_PAUSE_MILLISECONDS);
    return () => {
      clearTimeout(pause);
    };
  }, [text, lastSent]);

  return (
    <SearchField
      value={text}
      label="Search files"
      placeholder={SEARCH_PLACEHOLDERS[scope]}
      onChange={setText}
    />
  );
}
