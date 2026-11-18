import type { ReactElement } from "react";
import { useArtworkFiles, useCoins } from "../../data";
import { PageHeader, PixelCoin } from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import {
  BALANCE_COIN_SCALE,
  COMING_SOON_TEXT,
  COMING_SOON_TITLE,
  NO_ENTRY_TEXT,
  coinEntryRow,
  historyNote,
  shopBalance,
} from "./shop-view";
import styles from "./shop.module.css";

export function ShopPage(): ReactElement {
  const query = useCoins();
  const artwork = useArtworkFiles();
  const coins = query.data;
  return (
    <div className={styles["page"]}>
      <PageHeader title="Shop">
        <span className={styles["headerNote"]}>Milestones</span>
      </PageHeader>
      <LoadFailure queries={[query]} message="Couldn't load the coins" />
      {coins !== undefined && (
        <div className={styles["card"]}>
          <div className={styles["top"]}>
            <section className={styles["balance"]} aria-labelledby="balance">
              <h2 id="balance" className={styles["label"]}>
                Balance
              </h2>
              <p className={styles["figure"]}>
                <PixelCoin scale={BALANCE_COIN_SCALE} artwork={artwork} />
                {shopBalance(coins)}
              </p>
            </section>
            <section className={styles["soon"]} aria-labelledby="coming-soon">
              <h2 id="coming-soon" className={styles["soonTitle"]}>
                {COMING_SOON_TITLE}
              </h2>
              <p className={styles["soonText"]}>{COMING_SOON_TEXT}</p>
            </section>
          </div>
          <section className={styles["history"]} aria-labelledby="coin-history">
            <div className={styles["historyHeading"]}>
              <h2 id="coin-history" className={styles["historyTitle"]}>
                Coin history
              </h2>
              <p className={styles["historyNote"]}>{historyNote(coins)}</p>
            </div>
            {coins.entries.length === 0 ? (
              <p className={styles["empty"]}>{NO_ENTRY_TEXT}</p>
            ) : (
              <ul className={styles["entries"]}>
                {coins.entries.map(coinEntryRow).map((row) => (
                  <li key={row.id} className={styles["entry"]}>
                    <span className={styles["entryDate"]}>{row.date}</span>
                    <span className={styles["entryLabel"]}>{row.label}</span>
                    <span className={styles["entryAmount"]}>{row.amount}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
