import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Autosave, type AutosaveState } from "./autosave";

const DELAY = 700;

interface Deferred {
  readonly payload: string;
  resolve: () => void;
  reject: (error: unknown) => void;
}

let sent: Deferred[];
let states: AutosaveState<string>[];
let autosave: Autosave<string>;

function latestStatus(): string | undefined {
  return states.at(-1)?.status;
}

async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0);
}

beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  states = [];
  autosave = new Autosave<string>({
    delayMilliseconds: DELAY,
    save: (payload) =>
      new Promise<void>((resolve, reject) => {
        sent.push({ payload, resolve, reject });
      }),
    onChange: (state) => {
      states.push(state);
    },
  });
});

afterEach(() => {
  autosave.dispose();
  vi.useRealTimers();
});

describe("Autosave", () => {
  it("waits for a pause before saving", async () => {
    autosave.change("monday", "a");
    expect(latestStatus()).toBe("saving");

    await vi.advanceTimersByTimeAsync(DELAY - 1);
    expect(sent).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(sent.map((save) => save.payload)).toEqual(["a"]);
  });

  it("saves only the last of several quick changes", async () => {
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY - 100);
    autosave.change("monday", "ab");
    await vi.advanceTimersByTimeAsync(DELAY - 100);
    autosave.change("monday", "abc");
    await vi.advanceTimersByTimeAsync(DELAY);

    expect(sent.map((save) => save.payload)).toEqual(["abc"]);
  });

  it("reports saved once the save succeeds", async () => {
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY);
    expect(latestStatus()).toBe("saving");

    sent[0]?.resolve();
    await settle();

    expect(latestStatus()).toBe("saved");
    expect(states.at(-1)?.failures.size).toBe(0);
  });

  it("sends one request at a time and follows with the latest change", async () => {
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY);
    autosave.change("monday", "ab");
    autosave.change("monday", "abc");
    await vi.advanceTimersByTimeAsync(DELAY);
    expect(sent.map((save) => save.payload)).toEqual(["a"]);

    sent[0]?.resolve();
    await settle();
    expect(sent.map((save) => save.payload)).toEqual(["a", "abc"]);
    expect(latestStatus()).toBe("saving");

    sent[1]?.resolve();
    await settle();
    expect(latestStatus()).toBe("saved");
  });

  it("saves at once when flushed, as when the panel closes", async () => {
    autosave.change("monday", "a");
    const flushed = autosave.flush();
    await settle();

    expect(sent.map((save) => save.payload)).toEqual(["a"]);
    sent[0]?.resolve();
    await flushed;
    expect(latestStatus()).toBe("saved");
  });

  it("loses nothing when flushed while a save is in flight", async () => {
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY);
    autosave.change("monday", "ab");
    const flushed = autosave.flush();

    sent[0]?.resolve();
    await settle();
    expect(sent.map((save) => save.payload)).toEqual(["a", "ab"]);

    sent[1]?.resolve();
    await flushed;
    expect(latestStatus()).toBe("saved");
  });

  it("keeps the changes of two days apart", async () => {
    autosave.change("monday", "a");
    void autosave.flush();
    autosave.change("tuesday", "b");
    await vi.advanceTimersByTimeAsync(DELAY);

    sent[0]?.resolve();
    await settle();

    expect(sent.map((save) => save.payload)).toEqual(["a", "b"]);
  });

  it("does nothing when flushed with nothing to save", async () => {
    await autosave.flush();

    expect(sent).toHaveLength(0);
    expect(latestStatus()).toBe("idle");
  });

  it("reports a failure with its payload and its error", async () => {
    const error = new Error("offline");
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY);

    sent[0]?.reject(error);
    await settle();

    expect(latestStatus()).toBe("failed");
    expect(states.at(-1)?.failures.get("monday")).toEqual({
      payload: "a",
      error,
    });
  });

  it("sends the failed change again on retry", async () => {
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY);
    sent[0]?.reject(new Error("offline"));
    await settle();

    const retried = autosave.retry();
    await settle();
    expect(sent.map((save) => save.payload)).toEqual(["a", "a"]);
    expect(latestStatus()).toBe("saving");

    sent[1]?.resolve();
    await retried;
    expect(latestStatus()).toBe("saved");
    expect(states.at(-1)?.failures.size).toBe(0);
  });

  it("replaces a failed change with a newer one", async () => {
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY);
    sent[0]?.reject(new Error("refused"));
    await settle();

    autosave.change("monday", "ab");
    expect(latestStatus()).toBe("saving");
    expect(states.at(-1)?.failures.size).toBe(0);
    await vi.advanceTimersByTimeAsync(DELAY);

    expect(sent.map((save) => save.payload)).toEqual(["a", "ab"]);
  });

  it("drops a failure that a newer change already supersedes", async () => {
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY);
    autosave.change("monday", "ab");

    sent[0]?.reject(new Error("refused"));
    await settle();
    expect(latestStatus()).toBe("saving");
    expect(states.at(-1)?.failures.size).toBe(0);

    await vi.advanceTimersByTimeAsync(DELAY);
    sent[1]?.resolve();
    await settle();
    expect(latestStatus()).toBe("saved");
  });

  it("keeps the failure of one day while another day saves", async () => {
    autosave.change("monday", "a");
    await vi.advanceTimersByTimeAsync(DELAY);
    sent[0]?.reject(new Error("refused"));
    await settle();

    autosave.change("tuesday", "b");
    await vi.advanceTimersByTimeAsync(DELAY);
    sent[1]?.resolve();
    await settle();

    expect(latestStatus()).toBe("failed");
    expect([...(states.at(-1)?.failures.keys() ?? [])]).toEqual(["monday"]);
  });
});
