import {
  type ReactElement,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  useArtworkFiles,
  useGains,
  useMarkGainsShown,
  useReloadGains,
} from "../../data";
import { REDUCED_MOTION_QUERY } from "../../style";
import { useMediaQuery, useNarrowViewport } from "../../ui";
import { RewardChest } from "./RewardChest";
import {
  CHEST_SCALE,
  NARROW_CHEST_SCALE,
  NARROW_REWARD_BADGE_SCALE,
  REWARD_BADGE_SCALE,
  type RewardCard,
  balanceBefore,
  cardsOf,
  cardsToAdd,
  shownRequestOf,
} from "./reward-cards";

export interface RewardsProviderProps {
  pageKey: string;
  children: ReactNode;
}

const NO_CARDS: readonly RewardCard[] = [];

const RewardsShowingContext = createContext(false);

export function useRewardsShowing(): boolean {
  return useContext(RewardsShowingContext);
}

export function RewardsProvider({
  pageKey,
  children,
}: RewardsProviderProps): ReactElement {
  const gains = useGains().data;
  const reloadGains = useReloadGains();
  const markShown = useMarkGainsShown();
  const artwork = useArtworkFiles();
  const still = useMediaQuery(REDUCED_MOTION_QUERY);
  const narrow = useNarrowViewport();
  const [queue, setQueue] = useState(NO_CARDS);
  const [position, setPosition] = useState(0);
  const queued = useRef(new Set<string>());
  const marked = useRef(new Set<string>());
  const shownPage = useRef(pageKey);
  const card = queue[position];

  const remember = useCallback(
    (cards: readonly RewardCard[]): void => {
      const unmarked = cards.filter((each) => !marked.current.has(each.key));
      if (unmarked.length === 0) {
        return;
      }
      for (const each of unmarked) {
        marked.current.add(each.key);
      }
      markShown(shownRequestOf(unmarked)).catch(() => undefined);
    },
    [markShown],
  );

  useEffect(() => {
    if (shownPage.current !== pageKey) {
      shownPage.current = pageKey;
      void reloadGains();
    }
  }, [pageKey, reloadGains]);

  useEffect(() => {
    if (gains === undefined) {
      return;
    }
    const added = cardsToAdd(cardsOf(gains), queued.current);
    if (added.length === 0) {
      return;
    }
    for (const each of added) {
      queued.current.add(each.key);
    }
    setQueue((current) => [...current, ...added]);
  }, [gains]);

  useEffect(() => {
    if (card !== undefined) {
      remember([card]);
    }
  }, [card, remember]);

  const close = (): void => {
    setQueue(NO_CARDS);
    setPosition(0);
  };

  const showNext = (): void => {
    if (position + 1 < queue.length) {
      setPosition(position + 1);
    } else {
      close();
    }
  };

  const skipAll = (): void => {
    remember(queue.slice(position));
    close();
  };

  return (
    <RewardsShowingContext.Provider value={card !== undefined}>
      {children}
      {card !== undefined && gains !== undefined && (
        <RewardChest
          card={card}
          position={position}
          total={queue.length}
          balanceBefore={balanceBefore(queue, position, gains.balance)}
          still={still}
          chestScale={narrow ? NARROW_CHEST_SCALE : CHEST_SCALE}
          badgeScale={narrow ? NARROW_REWARD_BADGE_SCALE : REWARD_BADGE_SCALE}
          artwork={artwork}
          onNext={showNext}
          onSkip={skipAll}
        />
      )}
    </RewardsShowingContext.Provider>
  );
}
