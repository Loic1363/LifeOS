import {
  type LocalDateTime,
  parseLocalDateTime,
} from "../../domain/garmin/local-date-time.js";

const LOCAL_DATE_TIME_LENGTH = "YYYY-MM-DDTHH:MM:SS".length;

export function toLocalDateTimeColumn(value: LocalDateTime): Date {
  return new Date(`${value}Z`);
}

export function fromLocalDateTimeColumn(value: Date): LocalDateTime {
  const text = value.toISOString().slice(0, LOCAL_DATE_TIME_LENGTH);
  const parsed = parseLocalDateTime(text);
  if (parsed === null) {
    throw new Error(`${text} is not a local date and time`);
  }
  return parsed;
}

export function toOptionalLocalDateTimeColumn(
  value: LocalDateTime | null,
): Date | null {
  return value === null ? null : toLocalDateTimeColumn(value);
}

export function fromOptionalLocalDateTimeColumn(
  value: Date | null,
): LocalDateTime | null {
  return value === null ? null : fromLocalDateTimeColumn(value);
}
