import { type Server, createServer } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { busyPortsMessage, isPortInUse, portsInUse } from "./preview-ports.ts";

const servers: Server[] = [];

function listening(host: string): Promise<number> {
  const server = createServer();
  servers.push(server);
  return new Promise((resolve) => {
    server.listen(0, host, () => {
      const address = server.address();
      resolve(
        typeof address === "object" && address !== null ? address.port : 0,
      );
    });
  });
}

function closed(server: Server): Promise<void> {
  return new Promise((resolve) => {
    server.close(() => {
      resolve();
    });
  });
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map(closed));
});

describe("the port check", () => {
  it("sees a port in use on 127.0.0.1 and on ::1", async () => {
    expect(await isPortInUse(await listening("127.0.0.1"))).toBe(true);
    expect(await isPortInUse(await listening("::1"))).toBe(true);
  });

  it("sees a port free once nothing listens on it", async () => {
    const port = await listening("127.0.0.1");
    await Promise.all(servers.splice(0).map(closed));
    expect(await isPortInUse(port)).toBe(false);
  });

  it("lists only the ports in use", async () => {
    const busy = await listening("127.0.0.1");
    const freed = await listening("127.0.0.1");
    const last = servers.at(-1);
    if (last !== undefined) {
      servers.pop();
      await closed(last);
    }
    expect(await portsInUse([busy, freed])).toEqual([busy]);
  });

  it("says which port is in use and what to do", () => {
    const names = new Map([
      [5173, "web app"],
      [4000, "API"],
    ]);
    expect(busyPortsMessage([5173], names)).toBe(
      'Port 5173 (web app) is already in use. Stop the program that uses it (for example an "npm run dev" left open in another window), then start the preview again.',
    );
    expect(busyPortsMessage([5173, 4000], names)).toContain(
      "Port 5173 (web app) and port 4000 (API) are already in use",
    );
  });
});
