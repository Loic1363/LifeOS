import { describe, expect, it } from "vitest";
import {
  BAD_PORT_ADDRESS,
  NAMELESS_ADDRESS,
  addressFreeFailureOf,
} from "../../test/database-address-leaks.ts";
import {
  PREVIEW_DATABASE,
  PreviewDatabaseRefusal,
  administrativeUrlOf,
  previewDatabaseUrlFrom,
  requirePreviewDatabaseUrl,
} from "./preview-database.ts";
import {
  createPreviewDatabaseIfMissing,
  recreatePreviewDatabase,
  waitForDatabaseServer,
} from "./preview-database-admin.ts";
import {
  loadPreviewData,
  migratePreviewDatabase,
} from "./preview-data-loader.ts";

const UNREACHABLE = "postgresql://lifeos:secret@127.0.0.1:9";
const PREVIEW_URL = `postgresql://lifeos:secret@localhost:5432/${PREVIEW_DATABASE}`;

const REFUSED_URLS = [
  "postgresql://lifeos:secret@localhost:5432/lifeos",
  "postgresql://lifeos:secret@localhost:5432/lifeos_test",
  "postgresql://lifeos:secret@localhost:5432/postgres",
  "postgresql://lifeos:secret@localhost:5432/lifeos_preview_test",
  "postgresql://lifeos:secret@localhost:5432/LIFEOS_PREVIEW",
  "postgresql://lifeos:secret@localhost:5432/",
  "postgresql://lifeos:secret@192.168.1.20:5432/lifeos_preview",
  "postgresql://lifeos:secret@raspberrypi.local:5432/lifeos_preview",
  "postgresql://lifeos:secret@host.docker.internal:5432/lifeos_preview",
  "postgresql://lifeos:secret@localhost.example.com:5432/lifeos_preview",
  "mysql://lifeos:secret@localhost:3306/lifeos_preview",
  "not a url",
];

describe("the preview database guard", () => {
  it.each(REFUSED_URLS)("refuses %s", (url) => {
    expect(() => requirePreviewDatabaseUrl(url)).toThrow(
      PreviewDatabaseRefusal,
    );
  });

  it.each([
    PREVIEW_URL,
    `postgres://lifeos:secret@127.0.0.1:5432/${PREVIEW_DATABASE}`,
    `postgresql://lifeos:secret@[::1]:5432/${PREVIEW_DATABASE}?schema=public`,
    `postgresql://lifeos:secret@LOCALHOST/${PREVIEW_DATABASE}`,
  ])("accepts %s", (url) => {
    expect(requirePreviewDatabaseUrl(url)).toBe(url);
  });

  it("names the database it refuses and the one it accepts", () => {
    expect(() =>
      requirePreviewDatabaseUrl("postgresql://u:p@localhost/lifeos"),
    ).toThrow(
      'refuses the database "lifeos": it only works with lifeos_preview',
    );
  });

  it("derives the preview address from the development address, keeping its credentials", () => {
    expect(
      previewDatabaseUrlFrom(
        "postgresql://lifeos:s3cret@127.0.0.1:5432/lifeos",
      ),
    ).toBe("postgresql://lifeos:s3cret@127.0.0.1:5432/lifeos_preview");
  });

  it("refuses a missing or remote development address", () => {
    expect(() => previewDatabaseUrlFrom(undefined)).toThrow(
      "DATABASE_URL is missing from .env",
    );
    expect(() => previewDatabaseUrlFrom("  ")).toThrow(PreviewDatabaseRefusal);
    expect(() =>
      previewDatabaseUrlFrom("postgresql://lifeos:p@10.0.0.5:5432/lifeos"),
    ).toThrow(PreviewDatabaseRefusal);
  });

  it("reaches the administrative database only from the preview address", () => {
    expect(administrativeUrlOf(PREVIEW_URL)).toBe(
      "postgresql://lifeos:secret@localhost:5432/postgres",
    );
    expect(() =>
      administrativeUrlOf("postgresql://lifeos:secret@localhost:5432/lifeos"),
    ).toThrow(PreviewDatabaseRefusal);
  });
});

describe("every preview database operation", () => {
  const operations = [
    ["creating", (url: string) => createPreviewDatabaseIfMissing(url)],
    ["recreating", (url: string) => recreatePreviewDatabase(url)],
    ["waiting for", (url: string) => waitForDatabaseServer(url, 0)],
    ["migrating", (url: string) => migratePreviewDatabase(url)],
    [
      "loading fresh demo data into",
      (url: string) => loadPreviewData(url, "fresh"),
    ],
    [
      "refreshing old demo data in",
      (url: string) => loadPreviewData(url, "when-empty-or-old"),
    ],
  ] as const;

  for (const [action, operation] of operations) {
    it.each(["lifeos", "lifeos_test"])(
      `refuses ${action} %s before connecting`,
      async (name) => {
        await expect(operation(`${UNREACHABLE}/${name}`)).rejects.toThrow(
          PreviewDatabaseRefusal,
        );
      },
    );
  }
});

describe("preview database addresses that cannot be used", () => {
  const parsing: readonly [string, (address: string) => unknown][] = [
    ["previewDatabaseUrlFrom", previewDatabaseUrlFrom],
    ["requirePreviewDatabaseUrl", requirePreviewDatabaseUrl],
    ["administrativeUrlOf", administrativeUrlOf],
  ];

  it.each(parsing)(
    "%s refuses an invalid port without showing the address",
    (_name, use) => {
      const error = addressFreeFailureOf(
        () => use(BAD_PORT_ADDRESS),
        BAD_PORT_ADDRESS,
      );
      expect(error).toBeInstanceOf(PreviewDatabaseRefusal);
      expect(error.message).toBe(
        "The database address is not a valid PostgreSQL URL.",
      );
    },
  );

  it.each([
    ["requirePreviewDatabaseUrl", requirePreviewDatabaseUrl],
    ["administrativeUrlOf", administrativeUrlOf],
  ])(
    "%s refuses an address without a database name without showing it",
    (_name, use) => {
      const error = addressFreeFailureOf(
        () => use(NAMELESS_ADDRESS),
        NAMELESS_ADDRESS,
      );
      expect(error).toBeInstanceOf(PreviewDatabaseRefusal);
    },
  );
});
