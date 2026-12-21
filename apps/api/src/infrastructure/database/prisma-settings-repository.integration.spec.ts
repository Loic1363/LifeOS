import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { DEFAULT_SETTINGS } from "../../domain/settings/settings.js";
import { PrismaSettingsRepository } from "./prisma-settings-repository.js";

const prisma = createTestPrismaClient();
const repository = new PrismaSettingsRepository(prisma);

const DARK_SOURCE = {
  themeId: "default-dark",
  styleId: "source",
  language: "fr" as const,
  drinksLayout: "sidebar" as const,
  statisticsFrom: unsafeCalendarDate(2026, 11, 25),
};

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await truncateAll(prisma);
  await prisma.$disconnect();
});

describe("PrismaSettingsRepository", () => {
  it("answers with the default theme and Atlas from the initial row", async () => {
    expect(await repository.load()).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS).toEqual({
      themeId: "default",
      styleId: "atlas",
      language: "en",
      drinksLayout: "tabs",
      statisticsFrom: null,
    });
    expect(await prisma.appSettings.count()).toBe(1);
  });

  it("round trips the theme, the style, the language and the start of the statistics and keeps a single row", async () => {
    await repository.save(DARK_SOURCE);
    await repository.save({ ...DARK_SOURCE, themeId: "pixel-art" });

    expect(await repository.load()).toEqual({
      ...DARK_SOURCE,
      themeId: "pixel-art",
    });
    expect(await prisma.appSettings.count()).toBe(1);
  });

  it("answers with the defaults and writes the row again when the row is missing", async () => {
    await prisma.appSettings.deleteMany();

    expect(await repository.load()).toEqual(DEFAULT_SETTINGS);
    await repository.save(DARK_SOURCE);

    expect(await repository.load()).toEqual(DARK_SOURCE);
  });

  it("is back on the default theme and Classic once the test database is emptied", async () => {
    await repository.save(DARK_SOURCE);

    await truncateAll(prisma);

    expect(await repository.load()).toEqual(DEFAULT_SETTINGS);
    expect(await prisma.appSettings.count()).toBe(1);
  });

  it("goes back to an automatic start of the statistics", async () => {
    await repository.save(DARK_SOURCE);
    await repository.save({ ...DARK_SOURCE, statisticsFrom: null });

    expect((await repository.load()).statisticsFrom).toBeNull();
  });

  it("reads a language it does not know as English", async () => {
    await prisma.appSettings.update({
      where: { id: 1 },
      data: { language: "xx" },
    });

    expect((await repository.load()).language).toBe("en");
  });

  it("reads a layout of Drinks it does not know as the tabs", async () => {
    await prisma.appSettings.update({
      where: { id: 1 },
      data: { drinksLayout: "cards" },
    });

    expect((await repository.load()).drinksLayout).toBe("tabs");
  });

  it("refuses a second settings row in the database itself", async () => {
    await expect(
      prisma.appSettings.create({ data: { id: 2, themeId: "default" } }),
    ).rejects.toThrow();
  });
});
