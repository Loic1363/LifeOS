const TYPED_SO_FAR = /^\d{0,2}:?\d{0,2}$/;
const DIGITS_ONLY = /^(\d{1,2})(\d{2})$/;
const WITH_COLON = /^(\d{1,2}):(\d{2})$/;
const LAST_HOUR = 23;
const LAST_MINUTE = 59;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

export function isTimeEntry(text: string): boolean {
  return TYPED_SO_FAR.test(text);
}

export function parseTimeEntry(text: string): string | null {
  const match = WITH_COLON.exec(text.trim()) ?? DIGITS_ONLY.exec(text.trim());
  if (match === null) {
    return null;
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour > LAST_HOUR || minute > LAST_MINUTE
    ? null
    : `${twoDigits(hour)}:${twoDigits(minute)}`;
}
