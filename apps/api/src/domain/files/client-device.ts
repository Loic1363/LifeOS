export interface ClientDevice {
  readonly address: string;
  readonly loopback: boolean;
}

export const UNKNOWN_ADDRESS = "unknown";

const MAPPED_IPV4_PREFIX = "::ffff:";
const ADDRESS_SHAPE = /^[0-9a-f:.]{2,45}$/;
const IPV4_LOOPBACK = /^127(\.\d{1,3}){3}$/;
const IPV6_LOOPBACK = "::1";

function normalizedAddress(text: string | undefined): string {
  const trimmed = (text ?? "").trim().toLowerCase();
  const withoutZone = trimmed.split("%")[0] ?? "";
  const address = withoutZone.startsWith(MAPPED_IPV4_PREFIX)
    ? withoutZone.slice(MAPPED_IPV4_PREFIX.length)
    : withoutZone;
  return ADDRESS_SHAPE.test(address) ? address : UNKNOWN_ADDRESS;
}

export function isLoopbackAddress(address: string): boolean {
  return address === IPV6_LOOPBACK || IPV4_LOOPBACK.test(address);
}

function lastForwardedAddress(forwardedFor: string | undefined): string | null {
  const last = (forwardedFor ?? "").split(",").at(-1)?.trim() ?? "";
  return last === "" ? null : normalizedAddress(last);
}

export type TrustedProxies =
  | { readonly kind: "loopback" }
  | { readonly kind: "addresses"; readonly addresses: readonly string[] };

export const LOOPBACK_PROXIES: TrustedProxies = { kind: "loopback" };

export type TrustedProxiesReading =
  | { readonly ok: true; readonly value: TrustedProxies }
  | { readonly ok: false; readonly entry: string };

export function readTrustedProxies(text: string): TrustedProxiesReading {
  const entries = text
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
  if (entries.length === 0) {
    return { ok: true, value: LOOPBACK_PROXIES };
  }
  const refused = entries.find(
    (entry) => normalizedAddress(entry) === UNKNOWN_ADDRESS,
  );
  if (refused !== undefined) {
    return { ok: false, entry: refused };
  }
  return {
    ok: true,
    value: { kind: "addresses", addresses: entries.map(normalizedAddress) },
  };
}

export function isTrustedProxy(
  address: string,
  trusted: TrustedProxies,
): boolean {
  return trusted.kind === "loopback"
    ? isLoopbackAddress(address)
    : trusted.addresses.includes(address);
}

export function clientDeviceOf(
  socketAddress: string | undefined,
  forwardedFor: string | undefined,
  trusted: TrustedProxies = LOOPBACK_PROXIES,
): ClientDevice {
  const peer = normalizedAddress(socketAddress);
  const forwarded = isTrustedProxy(peer, trusted)
    ? lastForwardedAddress(forwardedFor)
    : null;
  const address = forwarded ?? peer;
  return { address, loopback: isLoopbackAddress(address) };
}
