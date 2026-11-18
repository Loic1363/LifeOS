import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import {
  BADGE_GAIN,
  COINS,
  HISTORY_GAINS,
  MISSION_GAIN,
} from "../../../test/reward-fixtures";
import {
  createDataClient,
  DataProvider,
  type DataClient,
} from "../DataProvider";
import {
  useCoins,
  useGains,
  useMarkGainsShown,
  useReloadGains,
  withoutShown,
} from "./milestones-queries";

let api: FakeApi;
let client: DataClient;

function wrapper({ children }: { children: ReactNode }): ReactElement {
  return <DataProvider client={client}>{children}</DataProvider>;
}

beforeEach(() => {
  client = createDataClient({ retries: 0 });
  api = new FakeApi("2026-11-11");
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("withoutShown", () => {
  const pending = {
    ...HISTORY_GAINS,
    gains: [BADGE_GAIN, MISSION_GAIN],
  };

  it("drops the gains that were shown and keeps the balance", () => {
    expect(withoutShown(pending, { ids: [7], history: false })).toEqual({
      ...pending,
      gains: [MISSION_GAIN],
    });
  });

  it("drops the history when it was shown", () => {
    expect(withoutShown(pending, { ids: [], history: true })).toEqual({
      ...pending,
      history: null,
    });
  });
});

describe("the coins and gains queries", () => {
  it("loads the coin history", async () => {
    api.coins = COINS;
    const { result } = renderHook(() => useCoins(), { wrapper });

    await waitFor(() => {
      expect(result.current.data).toEqual(COINS);
    });
  });

  it("marks gains as shown at once in what it holds, then on the server", async () => {
    api.gains = {
      balance: 60,
      history: null,
      gains: [BADGE_GAIN, MISSION_GAIN],
    };
    const { result } = renderHook(
      () => ({ gains: useGains().data, markShown: useMarkGainsShown() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.gains?.gains).toHaveLength(2);
    });

    await act(async () => {
      await result.current.markShown({ ids: [7], history: false });
    });

    await waitFor(() => {
      expect(result.current.gains?.gains).toEqual([MISSION_GAIN]);
    });
    expect(api.gains.gains).toEqual([MISSION_GAIN]);
    expect(
      api
        .requestsTo("POST", "/api/milestones/gains/shown")
        .map((request) => request.body),
    ).toEqual([{ ids: [7], history: false }]);
  });

  it("reloads the gains on demand", async () => {
    const { result } = renderHook(
      () => ({ gains: useGains().data, reload: useReloadGains() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.gains?.gains).toEqual([]);
    });
    api.gains = { balance: 10, history: null, gains: [MISSION_GAIN] };

    await act(async () => {
      await result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.gains?.gains).toEqual([MISSION_GAIN]);
    });
  });
});
