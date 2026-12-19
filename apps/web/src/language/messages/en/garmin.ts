export const garmin = {
  syncAction: "Sync Garmin",
  syncNow: "Sync now",
  syncing: "Syncing…",
  checking: "Checking Garmin…",
  neverSynced: "Never synced",
  notSetUp: "Garmin not set up",
  statusUnavailable: "Garmin status unavailable",
  startFailed: "Couldn't start the sync",
  synced: (when: string) => `Synced ${when}`,
  failed: (reason: string) => `Sync failed: ${reason}`,
  errors: {
    not_configured: "No Garmin key on the server",
    key_rejected: "Garmin key rejected",
    rate_limited: "Garmin asked to wait",
    garmin_unavailable: "Garmin unavailable",
    unexpected_response: "Unexpected answer from Garmin",
    interrupted: "Sync interrupted",
  },
  keyExpired: (day: string) =>
    `Your Garmin key expired on ${day}. Create a new one in Garmin Connect and update the server.`,
  keyExpires: (day: string) =>
    `Your Garmin key expires on ${day}. Create a new one in Garmin Connect and update the server.`,
  settings: {
    title: "Garmin",
    description:
      "The key and the sync interval are set on the server and shown here as configured.",
    connection: "Connection",
    key: "Key",
    lastSync: "Last sync",
    automaticSync: "Automatic sync",
    checkingConnection: "Checking…",
    notSetUp: "Not set up: no Garmin key on the server",
    keySet: "Key set on the server",
    keyRejected: "Key rejected by Garmin",
    expiredOn: (day: string) => `Expired on ${day}`,
    expiresOn: (day: string) => `Expires on ${day}`,
    off: "Off",
    everyMinutes: (minutes: number) =>
      minutes === 1 ? "Every minute" : `Every ${String(minutes)} minutes`,
    everyHours: (hours: number) =>
      hours === 1 ? "Every hour" : `Every ${String(hours)} hours`,
    everyHoursAndMinutes: (hours: number, minutes: number) =>
      `Every ${String(hours)} h ${String(minutes)} min`,
  },
};
