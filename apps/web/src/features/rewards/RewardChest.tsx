import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  useEffect,
  useRef,
} from "react";
import type { ArtworkFiles } from "../../data";
import { formatCapitalized } from "../../style";
import { Button, PixelBadge, PixelChest, PixelCoin } from "../../ui";
import { useChestMoment } from "./use-chest-moment";
import {
  COIN_SCALE,
  type RewardCard,
  balanceText,
  cardOverline,
  cardTitle,
  coinsGainText,
  countedCoins,
  positionText,
} from "./reward-cards";
import styles from "./rewards.module.css";

export interface RewardChestProps {
  card: RewardCard;
  position: number;
  total: number;
  balanceBefore: number;
  still: boolean;
  chestScale: number;
  badgeScale: number;
  artwork: ArtworkFiles;
  onNext: () => void;
  onSkip: () => void;
}

const DIALOG_LABEL = "Reward";

function buttonsOf(dialog: HTMLElement): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>("button:not(:disabled)")];
}

export function RewardChest({
  card,
  position,
  total,
  balanceBefore,
  still,
  chestScale,
  badgeScale,
  artwork,
  onNext,
  onSkip,
}: RewardChestProps): ReactElement {
  const moment = useChestMoment(card.key, still);
  const dialog = useRef<HTMLDivElement>(null);
  const next = useRef(onNext);
  const skip = useRef(onSkip);
  const last = position === total - 1;
  const counted = countedCoins(card.coins, moment.counted);
  const overline = cardOverline(card);
  const place = positionText(position, total);
  const badge = card.kind === "gain" ? card.gain.badge : null;

  useEffect(() => {
    next.current = onNext;
    skip.current = onSkip;
  }, [onNext, onSkip]);

  useEffect(() => {
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialog.current?.focus();
    return () => {
      if (trigger?.isConnected) {
        trigger.focus();
      }
    };
  }, []);

  useEffect(() => {
    const skipOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        skip.current();
      }
    };
    document.addEventListener("keydown", skipOnEscape);
    return () => {
      document.removeEventListener("keydown", skipOnEscape);
    };
  }, []);

  useEffect(() => {
    if (moment.finished && !still && !last) {
      next.current();
    }
  }, [moment.finished, still, last, card.key]);

  const keepFocusInside = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "Tab") {
      return;
    }
    const buttons = buttonsOf(event.currentTarget);
    const first = buttons[0];
    const lastButton = buttons.at(-1);
    if (first === undefined || lastButton === undefined) {
      event.preventDefault();
      return;
    }
    if (event.shiftKey && document.activeElement !== lastButton) {
      if (document.activeElement === first) {
        event.preventDefault();
        lastButton.focus();
      }
    } else if (!event.shiftKey && document.activeElement === lastButton) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className={styles["backdrop"]}>
      <div
        ref={dialog}
        className={styles["dialog"]}
        role="dialog"
        aria-modal="true"
        aria-label={DIALOG_LABEL}
        tabIndex={-1}
        data-revealed={moment.revealed}
        onKeyDown={keepFocusInside}
      >
        <div className={styles["chest"]}>
          <PixelChest
            frame={moment.frame}
            scale={chestScale}
            label={moment.revealed ? "An open chest" : "A chest opening"}
            artwork={artwork}
          />
        </div>
        <div
          className={styles["card"]}
          data-revealed={moment.revealed}
          aria-live="polite"
          aria-hidden={!moment.revealed}
        >
          {badge !== null && (
            <PixelBadge
              category={badge.category}
              tier={badge.tier}
              family={badge.family}
              scale={badgeScale}
              label={`${cardTitle(card)}, ${formatCapitalized(badge.tier)}`}
              artwork={artwork}
            />
          )}
          {overline !== null && (
            <p className={styles["overline"]}>{overline}</p>
          )}
          <h2 className={styles["title"]}>{cardTitle(card)}</h2>
          <p className={styles["coins"]}>
            <PixelCoin scale={COIN_SCALE} artwork={artwork} />
            <span>{coinsGainText(counted)}</span>
          </p>
          <p className={styles["balance"]}>
            {balanceText(balanceBefore + counted)}
          </p>
        </div>
        <div className={styles["footer"]}>
          <span className={styles["place"]}>{place}</span>
          <div className={styles["actions"]}>
            {!last && <Button onClick={onSkip}>Skip</Button>}
            {still && !last && (
              <Button variant="primary" onClick={onNext}>
                Next
              </Button>
            )}
            {last && (
              <Button variant="primary" onClick={onNext}>
                Done
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
