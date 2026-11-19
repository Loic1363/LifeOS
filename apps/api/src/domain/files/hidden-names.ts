const HIDDEN_SYSTEM_NAMES: readonly string[] = [
  "thumbs.db",
  "desktop.ini",
  "$recycle.bin",
  "system volume information",
];

const HIDDEN_PREFIX = ".";

export function isHiddenName(name: string): boolean {
  return (
    name.startsWith(HIDDEN_PREFIX) ||
    HIDDEN_SYSTEM_NAMES.includes(name.toLowerCase())
  );
}
