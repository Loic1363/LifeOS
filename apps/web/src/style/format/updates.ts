const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

export function formatElapsed(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  if (hours > 0) {
    return `${String(hours)} h ${String(minutes % MINUTES_PER_HOUR).padStart(2, "0")} min`;
  }
  if (minutes > 0) {
    return `${String(minutes)} min ${String(seconds % SECONDS_PER_MINUTE).padStart(2, "0")} s`;
  }
  return `${String(seconds)} s`;
}

export function formatDaysLeft(days: number): string {
  if (days < 0) {
    return days === -1
      ? "expired yesterday"
      : `expired ${String(-days)} days ago`;
  }
  if (days === 0) {
    return "expires today";
  }
  return days === 1 ? "expires tomorrow" : `expires in ${String(days)} days`;
}
