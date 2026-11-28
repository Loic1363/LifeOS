import type { DayLogRepository } from "../../application/day-log/day-log-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { DayLog } from "../../domain/day/day-log.js";
import {
  ALCOHOLIC_DRINK_TYPES,
  type AlcoholicDrinkType,
  type DrinkType,
} from "../../domain/day/drink-catalog.js";
import type { DrinkServing } from "../../domain/day/drink-serving.js";
import type { DrinkTimes } from "../../domain/day/drink-times.js";
import type { Outing } from "../../domain/day/outing.js";
import { normalizePersonName } from "../../domain/people/person-name.js";
import type { LoggedWeight } from "../../domain/weight/logged-weight.js";
import {
  fromDateColumn,
  fromDecimalColumn,
  toDateColumn,
} from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

interface DrinkServingRow {
  readonly type: DrinkType;
  readonly sizeMl: number | null;
  readonly quantity: number;
  readonly abvPercent: { toString(): string } | null;
}

interface DrinkTimeRow {
  readonly type: DrinkType;
  readonly drunkAt: Date;
}

interface OutingRow {
  readonly description: string;
  readonly startMinute: number | null;
  readonly endMinute: number | null;
  readonly people: readonly { readonly person: { readonly name: string } }[];
}

interface DayLogRow {
  readonly date: Date;
  readonly weightKg: { toString(): string } | null;
  readonly weightEstimated: boolean;
  readonly mood: number | null;
  readonly energy: number | null;
  readonly memo: string | null;
  readonly drinks: readonly DrinkServingRow[];
  readonly drinkTimes: readonly DrinkTimeRow[];
  readonly outings: readonly OutingRow[];
}

const ALCOHOLIC_SERVING_FILTER = {
  type: { in: [...ALCOHOLIC_DRINK_TYPES] },
  abvPercent: { gt: 0 },
  sizeMl: { gt: 0 },
  quantity: { gt: 0 },
};

const LOGGED_DAY_FILTER = {
  OR: [
    { weightKg: { not: null }, weightEstimated: false },
    { mood: { not: null } },
    { energy: { not: null } },
    { memo: { not: null } },
    { outings: { some: {} } },
    { drinks: { some: {} } },
  ],
};

function toDrinkServing(row: DrinkServingRow): DrinkServing {
  return {
    type: row.type,
    sizeMl: row.sizeMl,
    quantity: row.quantity,
    abvPercent: fromDecimalColumn(row.abvPercent),
  };
}

function toDrinkTimes(rows: readonly DrinkTimeRow[]): DrinkTimes {
  const times = {} as Record<AlcoholicDrinkType, readonly Date[]>;
  for (const type of ALCOHOLIC_DRINK_TYPES) {
    times[type] = rows
      .filter((row) => row.type === type)
      .map((row) => row.drunkAt);
  }
  return times;
}

function toOuting(row: OutingRow): Outing {
  return {
    description: row.description,
    startMinute: row.startMinute,
    endMinute: row.endMinute,
    people: row.people.map(({ person }) => person.name),
  };
}

function toDayLog(row: DayLogRow): DayLog {
  return {
    date: fromDateColumn(row.date),
    weightKg: fromDecimalColumn(row.weightKg),
    weightEstimated: row.weightEstimated,
    drinks: row.drinks.map(toDrinkServing),
    drinkTimes: toDrinkTimes(row.drinkTimes),
    outings: row.outings.map(toOuting),
    mood: row.mood,
    energy: row.energy,
    memo: row.memo,
  };
}

function dayColumns(day: DayLog) {
  return {
    weightKg: day.weightKg,
    weightEstimated: day.weightEstimated,
    mood: day.mood,
    energy: day.energy,
    memo: day.memo,
  };
}

function servingRows(day: DayLog) {
  return day.drinks.map((serving, index) => ({
    dayDate: toDateColumn(day.date),
    position: index,
    type: serving.type,
    sizeMl: serving.sizeMl,
    quantity: serving.quantity,
    abvPercent: serving.abvPercent,
  }));
}

function drinkTimeRows(day: DayLog) {
  return ALCOHOLIC_DRINK_TYPES.flatMap((type) =>
    day.drinkTimes[type].map((drunkAt, index) => ({
      dayDate: toDateColumn(day.date),
      type,
      position: index,
      drunkAt,
    })),
  );
}

const INCLUDE_DAY_PARTS_IN_ORDER = {
  drinks: { orderBy: { position: "asc" } },
  drinkTimes: { orderBy: { position: "asc" } },
  outings: {
    orderBy: { position: "asc" },
    include: {
      people: {
        orderBy: { position: "asc" },
        include: { person: { select: { name: true } } },
      },
    },
  },
} as const;

async function peopleNamedOn(
  transaction: Prisma.TransactionClient,
  dayDate: Date,
): Promise<readonly number[]> {
  const rows = await transaction.outingPerson.findMany({
    where: { outing: { dayDate } },
    select: { personId: true },
    distinct: ["personId"],
  });
  return rows.map((row) => row.personId);
}

async function forgetPeopleNoLongerNamed(
  transaction: Prisma.TransactionClient,
  personIds: readonly number[],
): Promise<void> {
  if (personIds.length === 0) {
    return;
  }
  await transaction.person.deleteMany({
    where: { id: { in: [...personIds] }, outings: { none: {} } },
  });
}

async function personIdOf(
  transaction: Prisma.TransactionClient,
  name: string,
): Promise<number> {
  const normalizedName = normalizePersonName(name);
  const person = await transaction.person.upsert({
    where: { normalizedName },
    create: { name, normalizedName },
    update: {},
    select: { id: true },
  });
  return person.id;
}

async function replaceOutings(
  transaction: Prisma.TransactionClient,
  day: DayLog,
): Promise<void> {
  const dayDate = toDateColumn(day.date);
  const namedBefore = await peopleNamedOn(transaction, dayDate);
  await transaction.outing.deleteMany({ where: { dayDate } });
  for (const [position, outing] of day.outings.entries()) {
    const personIds: number[] = [];
    for (const name of outing.people) {
      personIds.push(await personIdOf(transaction, name));
    }
    const stored = await transaction.outing.create({
      data: {
        dayDate,
        position,
        description: outing.description,
        startMinute: outing.startMinute,
        endMinute: outing.endMinute,
      },
      select: { id: true },
    });
    if (personIds.length > 0) {
      await transaction.outingPerson.createMany({
        data: personIds.map((personId, index) => ({
          outingId: stored.id,
          personId,
          position: index,
        })),
      });
    }
  }
  await forgetPeopleNoLongerNamed(transaction, namedBefore);
}

const REAL_WEIGHT_FILTER = {
  weightKg: { not: null },
  weightEstimated: false,
} as const;

const WEIGHT_COLUMNS = {
  date: true,
  weightKg: true,
  weightEstimated: true,
} as const;

interface WeightRow {
  readonly date: Date;
  readonly weightKg: { toString(): string } | null;
  readonly weightEstimated: boolean;
}

function toLoggedWeight(row: WeightRow): LoggedWeight[] {
  const weightKg = fromDecimalColumn(row.weightKg);
  return weightKg === null
    ? []
    : [
        {
          date: fromDateColumn(row.date),
          weightKg,
          estimated: row.weightEstimated,
        },
      ];
}

export class PrismaDayLogRepository implements DayLogRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async find(date: CalendarDate): Promise<DayLog | null> {
    const row = await this.prisma.dayLog.findUnique({
      where: { date: toDateColumn(date) },
      include: INCLUDE_DAY_PARTS_IN_ORDER,
    });
    return row === null ? null : toDayLog(row);
  }

  async findRange(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly DayLog[]> {
    const rows = await this.prisma.dayLog.findMany({
      where: { date: { gte: toDateColumn(from), lte: toDateColumn(to) } },
      include: INCLUDE_DAY_PARTS_IN_ORDER,
      orderBy: { date: "asc" },
    });
    return rows.map(toDayLog);
  }

  async save(day: DayLog): Promise<DayLog> {
    const date = toDateColumn(day.date);
    const columns = dayColumns(day);
    const rows = servingRows(day);
    const timeRows = drinkTimeRows(day);
    await this.prisma.$transaction(async (transaction) => {
      await transaction.dayLog.upsert({
        where: { date },
        create: { date, ...columns },
        update: columns,
      });
      await transaction.drinkServing.deleteMany({ where: { dayDate: date } });
      if (rows.length > 0) {
        await transaction.drinkServing.createMany({ data: rows });
      }
      await transaction.drinkTime.deleteMany({ where: { dayDate: date } });
      if (timeRows.length > 0) {
        await transaction.drinkTime.createMany({ data: timeRows });
      }
      await replaceOutings(transaction, day);
    });
    return (await this.find(day.date)) ?? day;
  }

  async remove(date: CalendarDate): Promise<void> {
    const dayDate = toDateColumn(date);
    await this.prisma.$transaction(async (transaction) => {
      const namedBefore = await peopleNamedOn(transaction, dayDate);
      await transaction.dayLog.deleteMany({ where: { date: dayDate } });
      await forgetPeopleNoLongerNamed(transaction, namedBefore);
    });
  }

  async listLoggedDates(): Promise<readonly CalendarDate[]> {
    const rows = await this.prisma.dayLog.findMany({
      where: LOGGED_DAY_FILTER,
      select: { date: true },
      orderBy: { date: "asc" },
    });
    return rows.map((row) => fromDateColumn(row.date));
  }

  async listDaysWithAlcohol(): Promise<readonly DayLog[]> {
    const rows = await this.prisma.dayLog.findMany({
      where: { drinks: { some: ALCOHOLIC_SERVING_FILTER } },
      include: INCLUDE_DAY_PARTS_IN_ORDER,
      orderBy: { date: "asc" },
    });
    return rows.map(toDayLog);
  }

  async findLatestWeightBefore(date: CalendarDate): Promise<number | null> {
    const row = await this.prisma.dayLog.findFirst({
      where: { date: { lt: toDateColumn(date) }, ...REAL_WEIGHT_FILTER },
      select: { weightKg: true },
      orderBy: { date: "desc" },
    });
    return row === null ? null : fromDecimalColumn(row.weightKg);
  }

  async listWeights(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly LoggedWeight[]> {
    const rows = await this.prisma.dayLog.findMany({
      where: {
        date: { gte: toDateColumn(from), lte: toDateColumn(to) },
        weightKg: { not: null },
      },
      select: WEIGHT_COLUMNS,
      orderBy: { date: "asc" },
    });
    return rows.flatMap(toLoggedWeight);
  }

  async findFirstWeight(): Promise<LoggedWeight | null> {
    return this.findOutermostWeight("asc");
  }

  async findLastWeight(): Promise<LoggedWeight | null> {
    return this.findOutermostWeight("desc");
  }

  async findLastRealWeight(): Promise<LoggedWeight | null> {
    const row = await this.prisma.dayLog.findFirst({
      where: REAL_WEIGHT_FILTER,
      select: WEIGHT_COLUMNS,
      orderBy: { date: "desc" },
    });
    return row === null ? null : (toLoggedWeight(row)[0] ?? null);
  }

  async findLastAlcoholicDrinkOnOrBefore(
    date: CalendarDate,
  ): Promise<CalendarDate | null> {
    const row = await this.prisma.drinkServing.findFirst({
      where: {
        dayDate: { lte: toDateColumn(date) },
        ...ALCOHOLIC_SERVING_FILTER,
      },
      select: { dayDate: true },
      orderBy: { dayDate: "desc" },
    });
    return row === null ? null : fromDateColumn(row.dayDate);
  }

  private async findOutermostWeight(
    order: "asc" | "desc",
  ): Promise<LoggedWeight | null> {
    const row = await this.prisma.dayLog.findFirst({
      where: { weightKg: { not: null } },
      select: WEIGHT_COLUMNS,
      orderBy: { date: order },
    });
    return row === null ? null : (toLoggedWeight(row)[0] ?? null);
  }
}
