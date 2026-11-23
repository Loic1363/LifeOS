import { describe, expect, it } from "vitest";
import {
  LOOPBACK_PROXIES,
  type TrustedProxies,
  UNKNOWN_ADDRESS,
  clientDeviceOf,
  isTrustedProxy,
  readTrustedProxies,
} from "./client-device.js";

const PROXY = "172.30.232.10";
const BEHIND_PROXY: TrustedProxies = { kind: "addresses", addresses: [PROXY] };

describe("readTrustedProxies", () => {
  it("trusts the machine itself when the setting is empty, as before the setting existed", () => {
    expect(readTrustedProxies("")).toEqual({
      ok: true,
      value: LOOPBACK_PROXIES,
    });
    expect(readTrustedProxies(" , ")).toEqual({
      ok: true,
      value: LOOPBACK_PROXIES,
    });
  });

  it("reads a list of addresses separated by commas, normalised", () => {
    expect(
      readTrustedProxies(` ${PROXY}, ::FFFF:10.0.0.1 ,fe80::1%eth0`),
    ).toEqual({
      ok: true,
      value: { kind: "addresses", addresses: [PROXY, "10.0.0.1", "fe80::1"] },
    });
  });

  it("refuses an entry that is not an address, and names it", () => {
    expect(readTrustedProxies(`${PROXY}, proxy`)).toEqual({
      ok: false,
      entry: "proxy",
    });
    expect(readTrustedProxies("172.30.232.0/24")).toEqual({
      ok: false,
      entry: "172.30.232.0/24",
    });
  });
});

describe("isTrustedProxy", () => {
  it("trusts any loopback address by default", () => {
    expect(isTrustedProxy("127.0.0.1", LOOPBACK_PROXIES)).toBe(true);
    expect(isTrustedProxy("::1", LOOPBACK_PROXIES)).toBe(true);
    expect(isTrustedProxy(PROXY, LOOPBACK_PROXIES)).toBe(false);
  });

  it("trusts only the listed addresses once a list is set, loopback included", () => {
    expect(isTrustedProxy(PROXY, BEHIND_PROXY)).toBe(true);
    expect(isTrustedProxy("127.0.0.1", BEHIND_PROXY)).toBe(false);
    expect(isTrustedProxy("172.30.232.11", BEHIND_PROXY)).toBe(false);
  });
});

describe("clientDeviceOf behind a configured proxy", () => {
  it.each([
    [PROXY, "192.168.1.20", "192.168.1.20", false],
    [`::ffff:${PROXY}`, "10.8.0.2", "10.8.0.2", false],
    [PROXY, "127.0.0.1, 192.168.1.20", "192.168.1.20", false],
    [PROXY, undefined, PROXY, false],
    [PROXY, "not an address", UNKNOWN_ADDRESS, false],
    ["192.168.1.20", "127.0.0.1", "192.168.1.20", false],
    ["172.30.232.11", "127.0.0.1", "172.30.232.11", false],
    ["127.0.0.1", "192.168.1.20", "127.0.0.1", true],
    ["::1", "10.8.0.2", "::1", true],
  ])(
    "from the socket %j and the forwarded addresses %j",
    (socket, forwarded, address, loopback) => {
      expect(clientDeviceOf(socket, forwarded, BEHIND_PROXY)).toEqual({
        address,
        loopback,
      });
    },
  );
});
