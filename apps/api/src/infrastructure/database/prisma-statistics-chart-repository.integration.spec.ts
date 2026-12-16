import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import type { ChartDetails } from "../../domain/statistics/statistics-chart.js";
import { PrismaStatisticsChartRepository } from "./prisma-statistics-chart-repository.js";

const SLEEP: ChartDetails = {
  title: "Sleep",
  type: "stackedBars",
  series: ["deepSleep", "lightSleep", "remSleep", "awakeTime"],
  period: 30,
};
const WEIGHT: ChartDetails = {
  title: "Weight",
  type: "lines",
  series: ["weight"],
  period: null,
};
const STEPS: ChartDetails = {
  title: "Steps",
  type: "area",
  series: ["steps"],
  period: 365,
};

const prisma = createTestPrismaClient();
const charts = new PrismaStatisticsChartRepository(prisma);

async function titles(): Promise<readonly string[]> {
  return (await charts.list()).map((chart) => chart.title);
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await truncateAll(prisma);
  await prisma.$disconnect();
});

describe("PrismaStatisticsChartRepository", () => {
  it("gives back what was stored, through another connection too", async () => {
    await charts.add(SLEEP);
    await charts.add(WEIGHT);
    const stored = [
      { id: 1, ...SLEEP },
      { id: 2, ...WEIGHT },
    ];
    const other = createTestPrismaClient();
    try {
      expect(await charts.list()).toEqual(stored);
      expect(await new PrismaStatisticsChartRepository(other).list()).toEqual(
        stored,
      );
    } finally {
      await other.$disconnect();
    }
  });

  it("changes a chart without moving it", async () => {
    await charts.add(SLEEP);
    await charts.add(WEIGHT);

    expect(await charts.update(1, STEPS)).toEqual({ id: 1, ...STEPS });
    expect(await charts.update(9, STEPS)).toBeNull();
    expect(await titles()).toEqual(["Steps", "Weight"]);
  });

  it("reorders, removes, and adds after the last one", async () => {
    await charts.add(SLEEP);
    await charts.add(WEIGHT);
    await charts.add(STEPS);
    await charts.reorder([3, 1, 2]);

    expect(await titles()).toEqual(["Steps", "Sleep", "Weight"]);
    expect(await charts.remove(1)).toBe(true);
    expect(await charts.remove(1)).toBe(false);
    await charts.add(SLEEP);
    expect(await titles()).toEqual(["Steps", "Weight", "Sleep"]);
  });

  it.each([
    ["an empty title", "('  ', 'lines', ARRAY['weight'], NULL, 0)"],
    ["no series", "('A', 'lines', ARRAY[]::varchar[], NULL, 0)"],
    ["five series", "('A', 'lines', ARRAY['a','b','c','d','e'], NULL, 0)"],
    ["a missing series", "('A', 'lines', ARRAY['a', NULL], NULL, 0)"],
    ["an unknown type", "('A', 'pie', ARRAY['weight'], NULL, 0)"],
    ["an unknown period", "('A', 'lines', ARRAY['weight'], 60, 0)"],
    ["a position below zero", "('A', 'lines', ARRAY['weight'], NULL, -1)"],
  ])("has a database that refuses %s", async (_, values) => {
    await expect(
      prisma.$executeRawUnsafe(
        `INSERT INTO "statistics_chart" ("title", "type", "series", "period_days", "position") VALUES ${values}`,
      ),
    ).rejects.toThrow();
  });
});
