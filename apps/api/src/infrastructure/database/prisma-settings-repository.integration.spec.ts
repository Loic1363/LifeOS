import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { DEFAULT_SETTINGS } from "../../domain/settings/settings.js";
import { PrismaSettingsRepository } from "./prisma-settings-repository.js";

const prisma = createTestPrismaClient();
const repository = new PrismaSettingsRepository(prisma);

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await truncateAll(prisma);
  await prisma.$disconnect();
});

describe("PrismaSettingsRepository", () => {
  it("answers with the default theme of the initial row", async () => {
    expect(await repository.load()).toEqual(DEFAULT_SETTINGS);
    expect(await prisma.appSettings.count()).toBe(1);
  });

  it("round trips the theme and keeps a single row", async () => {
    await repository.save({ themeId: "default-dark" });
    await repository.save({ themeId: "pixel-art" });

    expect(await repository.load()).toEqual({ themeId: "pixel-art" });
    expect(await prisma.appSettings.count()).toBe(1);
  });

  it("answers with the default theme and writes the row again when the row is missing", async () => {
    await prisma.appSettings.deleteMany();

    expect(await repository.load()).toEqual(DEFAULT_SETTINGS);
    await repository.save({ themeId: "default-dark" });

    expect(await repository.load()).toEqual({ themeId: "default-dark" });
  });

  it("is back on the default theme once the test database is emptied", async () => {
    await repository.save({ themeId: "default-dark" });

    await truncateAll(prisma);

    expect(await repository.load()).toEqual(DEFAULT_SETTINGS);
    expect(await prisma.appSettings.count()).toBe(1);
  });

  it("refuses a second settings row in the database itself", async () => {
    await expect(
      prisma.appSettings.create({ data: { id: 2, themeId: "default" } }),
    ).rejects.toThrow();
  });
});
