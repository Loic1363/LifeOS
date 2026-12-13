import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { fetchRefusesPort, listenOnFetchablePort } from "./fetchable-port.ts";

let server: Server | null = null;

afterEach(async () => {
  const running = server;
  server = null;
  if (running?.listening === true) {
    await new Promise((resolve) => running.close(resolve));
  }
});

describe("a port that fetch accepts", () => {
  it("knows the ports fetch refuses", () => {
    for (const port of [6000, 6665, 6669, 10080]) {
      expect(fetchRefusesPort(port)).toBe(true);
    }
    for (const port of [80, 4000, 6670, 49152]) {
      expect(fetchRefusesPort(port)).toBe(false);
    }
  });

  it("listens on a port that fetch accepts and answers there", async () => {
    server = createServer((_request, response) => {
      response.statusCode = 204;
      response.end();
    });
    const port = await listenOnFetchablePort(server);
    expect((server.address() as AddressInfo).port).toBe(port);
    expect(fetchRefusesPort(port)).toBe(false);
    expect((await fetch(`http://127.0.0.1:${String(port)}/`)).status).toBe(204);
  });

  it("listens again on another port while the port it got is refused, then frees the refused ones", async () => {
    server = createServer();
    const refused: number[] = [];
    const port = await listenOnFetchablePort(server, (candidate) => {
      if (refused.length < 3) {
        refused.push(candidate);
        return true;
      }
      return false;
    });
    expect(refused).toHaveLength(3);
    expect(new Set([...refused, port]).size).toBe(4);
    expect((server.address() as AddressInfo).port).toBe(port);
    for (const freed of refused) {
      const probe = createServer();
      await new Promise<void>((resolve) =>
        probe.listen(freed, "127.0.0.1", resolve),
      );
      await new Promise((resolve) => probe.close(resolve));
    }
  });
});
