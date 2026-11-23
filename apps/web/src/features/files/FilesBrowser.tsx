import type { ReactElement } from "react";
import { DesktopExplorer } from "./DesktopExplorer";
import { PhoneExplorer } from "./PhoneExplorer";
import { type FilesBrowserProps, useExplorer } from "./use-explorer";

export { EMPTY_FOLDER } from "./ExplorerEntries";
export {
  ENTRIES_SHOWN_AT_ONCE,
  type FilesBrowserProps,
  type NavigateOptions,
} from "./use-explorer";

export function FilesBrowser(props: FilesBrowserProps): ReactElement {
  const explorer = useExplorer(props);
  return explorer.narrow ? (
    <PhoneExplorer explorer={explorer} />
  ) : (
    <DesktopExplorer explorer={explorer} />
  );
}
