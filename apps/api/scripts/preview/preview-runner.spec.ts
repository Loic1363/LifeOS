import { describe, expect, it } from "vitest";
import {
  CTRL_C,
  answersWithin,
  holdsCtrlC,
  lineRelay,
  readyMessage,
} from "./preview-runner.ts";

describe("the output relay", () => {
  it("prefixes every complete line and keeps a partial line until it ends", () => {
    const lines: string[] = [];
    const relay = lineRelay("[api] ", (line) => {
      lines.push(line);
    });
    relay.push("Starting\r\nListen");
    relay.push("ing on 4000\npart");
    expect(lines).toEqual(["[api] Starting", "[api] Listening on 4000"]);
    relay.flush();
    expect(lines.at(-1)).toBe("[api] part");
  });
});

describe("the readiness check", () => {
  it("waits until the address answers", async () => {
    let calls = 0;
    const answered = await answersWithin("http://localhost:1", 5000, () => {
      calls += 1;
      return calls < 3
        ? Promise.reject(new Error("refused"))
        : Promise.resolve(new Response("ok"));
    });
    expect(answered).toBe(true);
    expect(calls).toBe(3);
  });

  it("gives up when the address never answers or is no longer worth waiting for", async () => {
    expect(
      await answersWithin("http://localhost:1", 600, () =>
        Promise.resolve(new Response("down", { status: 503 })),
      ),
    ).toBe(false);
    expect(
      await answersWithin(
        "http://localhost:1",
        5000,
        () => Promise.resolve(new Response("ok")),
        () => false,
      ),
    ).toBe(false);
  });
});

describe("the stop request", () => {
  it("is Ctrl+C typed in the window", () => {
    expect(holdsCtrlC(Buffer.from(CTRL_C))).toBe(true);
    expect(holdsCtrlC("q")).toBe(false);
  });
});

describe("the ready message", () => {
  it("tells how long the launch took", () => {
    expect(readyMessage("http://localhost:5173", "1000", 13_500)).toBe(
      "LifeOS preview is open on http://localhost:5173 (ready 12.5 s after the start)",
    );
    expect(readyMessage("http://localhost:5173", undefined, 1)).toBe(
      "LifeOS preview is open on http://localhost:5173",
    );
  });
});
