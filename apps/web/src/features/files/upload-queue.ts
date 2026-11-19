export type UploadState =
  "waiting" | "sending" | "done" | "failed" | "cancelled";

export interface UploadItem {
  readonly id: number;
  readonly name: string;
  readonly folder: string;
  readonly totalBytes: number;
  readonly sentBytes: number;
  readonly state: UploadState;
  readonly error: string | null;
}

export interface NewUpload {
  readonly id: number;
  readonly name: string;
  readonly folder: string;
  readonly totalBytes: number;
}

export type UploadEvent =
  | { readonly kind: "added"; readonly uploads: readonly NewUpload[] }
  | { readonly kind: "started"; readonly id: number }
  | {
      readonly kind: "progressed";
      readonly id: number;
      readonly sentBytes: number;
      readonly totalBytes: number;
    }
  | { readonly kind: "finished"; readonly id: number }
  | { readonly kind: "failed"; readonly id: number; readonly error: string }
  | { readonly kind: "cancelled"; readonly id: number }
  | { readonly kind: "cleared" };

const ENDED: readonly UploadState[] = ["done", "failed", "cancelled"];

export function hasEnded(item: UploadItem): boolean {
  return ENDED.includes(item.state);
}

function changed(
  items: readonly UploadItem[],
  id: number,
  change: (item: UploadItem) => UploadItem,
): readonly UploadItem[] {
  return items.map((item) => (item.id === id ? change(item) : item));
}

export function uploadsAfter(
  items: readonly UploadItem[],
  event: UploadEvent,
): readonly UploadItem[] {
  switch (event.kind) {
    case "added":
      return [
        ...items,
        ...event.uploads.map((upload) => ({
          ...upload,
          sentBytes: 0,
          state: "waiting" as const,
          error: null,
        })),
      ];
    case "started":
      return changed(items, event.id, (item) =>
        item.state === "waiting" ? { ...item, state: "sending" } : item,
      );
    case "progressed":
      return changed(items, event.id, (item) =>
        item.state === "sending"
          ? {
              ...item,
              sentBytes: Math.min(event.sentBytes, event.totalBytes),
              totalBytes: event.totalBytes,
            }
          : item,
      );
    case "finished":
      return changed(items, event.id, (item) => ({
        ...item,
        sentBytes: item.totalBytes,
        state: "done",
      }));
    case "failed":
      return changed(items, event.id, (item) =>
        hasEnded(item)
          ? item
          : { ...item, state: "failed", error: event.error },
      );
    case "cancelled":
      return changed(items, event.id, (item) =>
        hasEnded(item) ? item : { ...item, state: "cancelled" },
      );
    case "cleared":
      return items.filter((item) => !hasEnded(item));
  }
}

export function nextToSend(items: readonly UploadItem[]): UploadItem | null {
  if (items.some((item) => item.state === "sending")) {
    return null;
  }
  return items.find((item) => item.state === "waiting") ?? null;
}

export function isUploading(items: readonly UploadItem[]): boolean {
  return items.some((item) => !hasEnded(item));
}

export function fractionOf(item: UploadItem): number {
  if (item.state === "done") {
    return 1;
  }
  return item.totalBytes === 0 ? 0 : item.sentBytes / item.totalBytes;
}

export function uploadsHeading(items: readonly UploadItem[]): string {
  const ended = items.filter(hasEnded).length;
  if (ended < items.length) {
    return `Uploading ${String(ended + 1)} of ${String(items.length)}`;
  }
  const failed = items.filter((item) => item.state === "failed").length;
  const done = items.filter((item) => item.state === "done").length;
  if (failed > 0) {
    return `${String(done)} uploaded, ${String(failed)} failed`;
  }
  return done === 1 ? "1 file uploaded" : `${String(done)} files uploaded`;
}
