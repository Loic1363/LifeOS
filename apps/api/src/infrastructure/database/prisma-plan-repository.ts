import type { PlanRepository } from "../../application/plans/plan-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  GoalTarget,
  PlanOccurrence,
} from "../../domain/plans/occurrence.js";
import type {
  Plan,
  PlanDetails,
  PlanLifetime,
  PlanLink,
} from "../../domain/plans/plan.js";
import type { PlanRhythm } from "../../domain/plans/plan-rhythm.js";
import {
  fromDateColumn,
  fromDecimalColumn,
  toDateColumn,
} from "./calendar-date-column.js";
import type { PrismaClient } from "./generated/prisma/client.js";
import type {
  PlanGoalPeriod,
  PlanGoalUnit,
  PlanIntervalUnit,
  PlanOccurrenceState,
  PlanResolver,
  PlanRhythmKind,
} from "./generated/prisma/enums.js";

type Decimal = { toString(): string } | null;

interface PlanRow {
  readonly id: number;
  readonly category: Plan["category"];
  readonly name: string;
  readonly routineId: number | null;
  readonly seriesId: number | null;
  readonly bookId: number | null;
  readonly rhythmKind: PlanRhythmKind;
  readonly weekdays: readonly number[];
  readonly startMinute: number | null;
  readonly endMinute: number | null;
  readonly intervalCount: number | null;
  readonly intervalUnit: PlanIntervalUnit | null;
  readonly toleranceDays: number | null;
  readonly dayOfMonth: number | null;
  readonly goalPeriod: PlanGoalPeriod | null;
  readonly goalUnit: PlanGoalUnit | null;
  readonly goalAmount: Decimal;
  readonly targetKm: Decimal;
  readonly activeFrom: Date;
  readonly pausedOn: Date | null;
  readonly archivedOn: Date | null;
}

interface OccurrenceRow {
  readonly planId: number;
  readonly dueOn: Date;
  readonly plannedOn: Date;
  readonly windowStart: Date;
  readonly windowEnd: Date;
  readonly state: PlanOccurrenceState;
  readonly doneOn: Date | null;
  readonly declinedOn: Date | null;
  readonly resolvedBy: PlanResolver;
  readonly title: string;
  readonly startMinute: number | null;
  readonly endMinute: number | null;
  readonly targetKm: Decimal;
  readonly goalPeriod: PlanGoalPeriod | null;
  readonly goalUnit: PlanGoalUnit | null;
  readonly goalAmount: Decimal;
  readonly amount: Decimal;
}

const NO_RHYTHM_COLUMNS = {
  weekdays: [] as number[],
  startMinute: null,
  endMinute: null,
  intervalCount: null,
  intervalUnit: null,
  toleranceDays: null,
  dayOfMonth: null,
  goalPeriod: null,
  goalUnit: null,
  goalAmount: null,
};

function linkOf(row: PlanRow): PlanLink | null {
  if (row.routineId !== null) {
    return { kind: "routine", id: row.routineId };
  }
  if (row.seriesId !== null) {
    return { kind: "series", id: row.seriesId };
  }
  return row.bookId === null ? null : { kind: "book", id: row.bookId };
}

function rhythmOf(row: PlanRow): PlanRhythm {
  switch (row.rhythmKind) {
    case "weekdays":
      return {
        kind: "weekdays",
        weekdays: [...row.weekdays].sort((left, right) => left - right),
        startMinute: row.startMinute,
        endMinute: row.endMinute,
      };
    case "interval":
      return {
        kind: "interval",
        every: row.intervalCount ?? 1,
        unit: row.intervalUnit ?? "days",
        toleranceDays: row.toleranceDays ?? 0,
      };
    case "monthly":
      return {
        kind: "monthly",
        dayOfMonth: row.dayOfMonth ?? 1,
        toleranceDays: row.toleranceDays ?? 0,
      };
    case "goal":
      return {
        kind: "goal",
        period: row.goalPeriod ?? "week",
        unit: row.goalUnit ?? "pages",
        amount: fromDecimalColumn(row.goalAmount) ?? 0,
      };
  }
}

function toPlan(row: PlanRow): Plan {
  return {
    id: row.id,
    category: row.category,
    name: row.name,
    link: linkOf(row),
    rhythm: rhythmOf(row),
    targetKm: fromDecimalColumn(row.targetKm),
    activeFrom: fromDateColumn(row.activeFrom),
    pausedOn: row.pausedOn === null ? null : fromDateColumn(row.pausedOn),
    archivedOn: row.archivedOn === null ? null : fromDateColumn(row.archivedOn),
  };
}

function rhythmColumns(rhythm: PlanRhythm) {
  switch (rhythm.kind) {
    case "weekdays":
      return {
        ...NO_RHYTHM_COLUMNS,
        weekdays: [...rhythm.weekdays],
        startMinute: rhythm.startMinute,
        endMinute: rhythm.endMinute,
      };
    case "interval":
      return {
        ...NO_RHYTHM_COLUMNS,
        intervalCount: rhythm.every,
        intervalUnit: rhythm.unit,
        toleranceDays: rhythm.toleranceDays,
      };
    case "monthly":
      return {
        ...NO_RHYTHM_COLUMNS,
        dayOfMonth: rhythm.dayOfMonth,
        toleranceDays: rhythm.toleranceDays,
      };
    case "goal":
      return {
        ...NO_RHYTHM_COLUMNS,
        goalPeriod: rhythm.period,
        goalUnit: rhythm.unit,
        goalAmount: rhythm.amount,
      };
  }
}

function detailColumns(details: PlanDetails) {
  const { link } = details;
  return {
    category: details.category,
    name: details.name,
    routineId: link?.kind === "routine" ? link.id : null,
    seriesId: link?.kind === "series" ? link.id : null,
    bookId: link?.kind === "book" ? link.id : null,
    rhythmKind: details.rhythm.kind,
    ...rhythmColumns(details.rhythm),
    targetKm: details.targetKm,
  };
}

function goalOf(row: OccurrenceRow): GoalTarget | null {
  const amount = fromDecimalColumn(row.goalAmount);
  return row.goalPeriod === null || row.goalUnit === null || amount === null
    ? null
    : { period: row.goalPeriod, unit: row.goalUnit, amount };
}

function toOccurrence(row: OccurrenceRow): PlanOccurrence {
  return {
    planId: row.planId,
    dueOn: fromDateColumn(row.dueOn),
    plannedOn: fromDateColumn(row.plannedOn),
    windowStart: fromDateColumn(row.windowStart),
    windowEnd: fromDateColumn(row.windowEnd),
    state: row.state,
    doneOn: row.doneOn === null ? null : fromDateColumn(row.doneOn),
    declinedOn: row.declinedOn === null ? null : fromDateColumn(row.declinedOn),
    resolvedBy: row.resolvedBy,
    snapshot: {
      title: row.title,
      startMinute: row.startMinute,
      endMinute: row.endMinute,
      targetKm: fromDecimalColumn(row.targetKm),
      goal: goalOf(row),
    },
    amount: fromDecimalColumn(row.amount),
    stored: true,
  };
}

function storedState(occurrence: PlanOccurrence): PlanOccurrenceState {
  if (occurrence.state === "planned") {
    throw new Error("A planned occurrence is derived, never stored");
  }
  return occurrence.state;
}

function occurrenceColumns(occurrence: PlanOccurrence) {
  const { snapshot } = occurrence;
  return {
    plannedOn: toDateColumn(occurrence.plannedOn),
    windowStart: toDateColumn(occurrence.windowStart),
    windowEnd: toDateColumn(occurrence.windowEnd),
    state: storedState(occurrence),
    doneOn: occurrence.doneOn === null ? null : toDateColumn(occurrence.doneOn),
    declinedOn:
      occurrence.declinedOn === null
        ? null
        : toDateColumn(occurrence.declinedOn),
    resolvedBy: occurrence.resolvedBy ?? "manual",
    title: snapshot.title,
    startMinute: snapshot.startMinute,
    endMinute: snapshot.endMinute,
    targetKm: snapshot.targetKm,
    goalPeriod: snapshot.goal?.period ?? null,
    goalUnit: snapshot.goal?.unit ?? null,
    goalAmount: snapshot.goal?.amount ?? null,
    amount: occurrence.amount,
  };
}

export class PrismaPlanRepository implements PlanRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly Plan[]> {
    const rows = await this.prisma.plan.findMany({ orderBy: { id: "asc" } });
    return rows.map(toPlan);
  }

  async find(id: number): Promise<Plan | null> {
    const row = await this.prisma.plan.findUnique({ where: { id } });
    return row === null ? null : toPlan(row);
  }

  async add(details: PlanDetails, activeFrom: CalendarDate): Promise<Plan> {
    const row = await this.prisma.plan.create({
      data: { ...detailColumns(details), activeFrom: toDateColumn(activeFrom) },
    });
    return toPlan(row);
  }

  async update(id: number, details: PlanDetails): Promise<Plan | null> {
    const { count } = await this.prisma.plan.updateMany({
      where: { id },
      data: detailColumns(details),
    });
    return count === 0 ? null : this.find(id);
  }

  async setLifetime(id: number, lifetime: PlanLifetime): Promise<Plan | null> {
    const { count } = await this.prisma.plan.updateMany({
      where: { id },
      data: {
        activeFrom: toDateColumn(lifetime.activeFrom),
        pausedOn:
          lifetime.pausedOn === null ? null : toDateColumn(lifetime.pausedOn),
        archivedOn:
          lifetime.archivedOn === null
            ? null
            : toDateColumn(lifetime.archivedOn),
      },
    });
    return count === 0 ? null : this.find(id);
  }

  async listOccurrences(): Promise<readonly PlanOccurrence[]> {
    const rows = await this.prisma.planOccurrence.findMany({
      orderBy: [{ planId: "asc" }, { dueOn: "asc" }],
    });
    return rows.map(toOccurrence);
  }

  async saveOccurrences(occurrences: readonly PlanOccurrence[]): Promise<void> {
    if (occurrences.length === 0) {
      return;
    }
    await this.prisma.$transaction(
      occurrences.map((occurrence) => {
        const key = {
          planId: occurrence.planId,
          dueOn: toDateColumn(occurrence.dueOn),
        };
        const columns = occurrenceColumns(occurrence);
        return this.prisma.planOccurrence.upsert({
          where: { planId_dueOn: key },
          create: { ...key, ...columns },
          update: columns,
        });
      }),
    );
  }

  async removeOccurrences(
    planId: number,
    dueDates: readonly CalendarDate[],
  ): Promise<void> {
    if (dueDates.length === 0) {
      return;
    }
    await this.prisma.planOccurrence.deleteMany({
      where: { planId, dueOn: { in: dueDates.map(toDateColumn) } },
    });
  }

  async removeAll(): Promise<void> {
    await this.prisma.planOccurrence.deleteMany();
    await this.prisma.plan.deleteMany();
  }
}
