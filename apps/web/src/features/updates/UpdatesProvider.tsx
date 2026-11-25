import type {
  Operation,
  OperationProgress as Progress,
} from "@lifeos/contracts";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  useOperationPolling,
  useRefreshAfterOperation,
  useUpdateActions,
  useUpdates,
} from "../../data";
import { useRewardsShowing } from "../rewards/RewardsProvider";
import { OperationProgress } from "./OperationProgress";
import { NoticeDialog, UpdateDialog } from "./UpdateDialog";
import { releaseOf } from "./updates-view";

export const OFFER_SHOWN_KEY = "lifeos.updates.offer-shown";

export interface UpdatesProviderProps {
  onOpenDetails: (operationId: string) => void;
  children: ReactNode;
}

interface UpdatesContextValue {
  readonly watching: boolean;
  readonly watch: (operation: Operation) => void;
}

const UpdatesContext = createContext<UpdatesContextValue>({
  watching: false,
  watch: () => undefined,
});

export function useUpdatesWatching(): boolean {
  return useContext(UpdatesContext).watching;
}

export function useWatchOperation(): (operation: Operation) => void {
  return useContext(UpdatesContext).watch;
}

export function latestOf(
  watched: Operation,
  progress: Progress | null,
): Operation {
  if (progress?.operation?.id === watched.id) {
    return progress.operation;
  }
  if (progress?.lastOperation?.id === watched.id) {
    return progress.lastOperation;
  }
  return watched;
}

function offerShownEarlier(): boolean {
  try {
    return sessionStorage.getItem(OFFER_SHOWN_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberOfferShown(): void {
  try {
    sessionStorage.setItem(OFFER_SHOWN_KEY, "1");
  } catch {
    return;
  }
}

export function UpdatesProvider({
  onOpenDetails,
  children,
}: UpdatesProviderProps): ReactElement {
  const updates = useUpdates().data;
  const actions = useUpdateActions();
  const refresh = useRefreshAfterOperation();
  const rewardsShowing = useRewardsShowing();
  const [watched, setWatched] = useState<Operation | null>(null);
  const [shownEarlier] = useState(offerShownEarlier);
  const [offerDismissed, setOfferDismissed] = useState(false);
  const running = updates?.operation ?? null;
  const poll = useOperationPolling(watched !== null);

  useEffect(() => {
    if (running !== null) {
      setWatched((current) => (current?.id === running.id ? current : running));
    }
  }, [running]);

  const watch = useCallback((operation: Operation) => {
    setWatched(operation);
    setOfferDismissed(true);
  }, []);

  const shown = watched === null ? null : latestOf(watched, poll.progress);
  const offered =
    updates?.offer == null ? null : releaseOf(updates, updates.offer);
  const showOffer =
    updates !== undefined &&
    offered !== null &&
    !shownEarlier &&
    !offerDismissed &&
    !rewardsShowing &&
    watched === null &&
    updates.operation === null &&
    updates.notice === null;
  const notice =
    watched === null && !rewardsShowing ? (updates?.notice ?? null) : null;

  useEffect(() => {
    if (showOffer) {
      rememberOfferShown();
    }
  }, [showOffer]);

  const closeProgress = useCallback(
    (operation: Operation) => {
      setWatched(null);
      actions.noticeSeen(operation.id).catch(() => undefined);
      refresh();
    },
    [actions, refresh],
  );

  const value = useMemo(
    () => ({ watching: watched !== null, watch }),
    [watched, watch],
  );

  return (
    <UpdatesContext.Provider value={value}>
      {children}
      {shown !== null && (
        <OperationProgress
          operation={shown}
          reconnecting={poll.reconnecting}
          onDetails={() => {
            closeProgress(shown);
            onOpenDetails(shown.id);
          }}
          onReload={() => {
            window.location.reload();
          }}
          onClose={() => {
            closeProgress(shown);
          }}
        />
      )}
      {shown === null && notice !== null && updates !== undefined && (
        <NoticeDialog
          operation={notice}
          release={releaseOf(updates, notice.toVersion)}
          onDetails={() => {
            actions.noticeSeen(notice.id).catch(() => undefined);
            onOpenDetails(notice.id);
          }}
          onClose={() => {
            actions.noticeSeen(notice.id).catch(() => undefined);
          }}
        />
      )}
      {showOffer && notice === null && (
        <UpdateDialog
          release={offered}
          installedVersion={updates.installedVersion}
          onInstall={async (password) => {
            watch(
              await actions.install({
                version: offered.version,
                password,
                acceptedRestore: null,
              }),
            );
          }}
          onLater={() => {
            setOfferDismissed(true);
            actions.remindLater().catch(() => undefined);
          }}
          onSkip={() => {
            setOfferDismissed(true);
            actions.skip(offered.version).catch(() => undefined);
          }}
        />
      )}
    </UpdatesContext.Provider>
  );
}
