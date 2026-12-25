import { describe, expect, it } from "vitest";
import {
  ROMAIN,
  SARAH,
  THOMAS,
  ZOE,
  socialOuting,
} from "../../../test/social-outings.js";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  averageGroupSize,
  newPeopleCount,
  peopleSeenIn,
  quietPeople,
  tallyPeople,
} from "./people-figures.js";
import { type SocialPerson, periodEndingOn } from "./social-outing.js";

const FRIDAY = unsafeCalendarDate(2026, 12, 25);
const LAST_30_DAYS = periodEndingOn(FRIDAY, 30);

function seen(daysAgo: number, ...people: SocialPerson[]) {
  return socialOuting(addDays(FRIDAY, -daysAgo), { people });
}

function person(id: number): SocialPerson {
  return { id, name: `Friend ${String(id).padStart(2, "0")}` };
}

describe("peopleSeenIn", () => {
  it("is nobody without an outing or without people", () => {
    expect(peopleSeenIn([], LAST_30_DAYS)).toEqual([]);
    expect(peopleSeenIn([seen(0)], LAST_30_DAYS)).toEqual([]);
  });

  it("counts the outings of each person over 30 days, most seen first", () => {
    const tallies = peopleSeenIn(
      [
        seen(0, SARAH, ROMAIN),
        seen(3, ROMAIN),
        seen(9, ROMAIN, THOMAS),
        seen(30, THOMAS, ZOE),
      ],
      LAST_30_DAYS,
    );

    expect(
      tallies.map(({ person: { name }, outings }) => [name, outings]),
    ).toEqual([
      ["Romain", 3],
      ["Sarah", 1],
      ["Thomas", 1],
    ]);
    expect(tallies[0]?.lastSeen).toEqual(FRIDAY);
  });

  it("puts the person seen most recently first on a tie", () => {
    expect(
      tallyPeople([seen(5, THOMAS), seen(1, ROMAIN)]).map(
        ({ person: { id } }) => id,
      ),
    ).toEqual([ROMAIN.id, THOMAS.id]);
  });

  it("keeps apart two people with the same name and different ids", () => {
    const other = { id: 99, name: "Romain" };

    expect(tallyPeople([seen(1, ROMAIN, other)])).toHaveLength(2);
  });
});

describe("newPeopleCount", () => {
  it("counts the people seen for the first time ever in the 30 days", () => {
    const history = [
      seen(200, ROMAIN),
      seen(31, THOMAS),
      seen(2, ROMAIN, SARAH, THOMAS),
      seen(29, ZOE),
    ];

    expect(newPeopleCount(history, LAST_30_DAYS)).toBe(2);
  });

  it("is zero without people and ignores outings after the date", () => {
    expect(newPeopleCount([], LAST_30_DAYS)).toBe(0);
    expect(
      newPeopleCount(
        [socialOuting(addDays(FRIDAY, 1), { people: [ZOE] })],
        LAST_30_DAYS,
      ),
    ).toBe(0);
  });
});

describe("quietPeople", () => {
  it("lists the people seen twice or more but not in the last 14 days", () => {
    const quiet = quietPeople(
      [
        seen(60, ROMAIN),
        seen(14, ROMAIN),
        seen(40, SARAH),
        seen(13, THOMAS),
        seen(50, THOMAS),
        seen(80, ZOE),
      ],
      FRIDAY,
    );

    expect(quiet).toEqual([
      {
        person: ROMAIN,
        outings: 2,
        lastSeen: addDays(FRIDAY, -14),
        daysSince: 14,
      },
    ]);
  });

  it("puts the most seen overall first and keeps five at most", () => {
    const history = Array.from({ length: 7 }, (_, index) => {
      const friend = person(index + 1);
      return Array.from({ length: index + 2 }, (__, time) =>
        seen(20 + time, friend),
      );
    }).flat();

    const quiet = quietPeople(history, FRIDAY);

    expect(quiet.map(({ person: { id } }) => id)).toEqual([7, 6, 5, 4, 3]);
    expect(quiet[0]).toMatchObject({ outings: 8, daysSince: 20 });
  });

  it("is nobody without history", () => {
    expect(quietPeople([], FRIDAY)).toEqual([]);
  });
});

describe("averageGroupSize", () => {
  const on = (date: CalendarDate, people: readonly SocialPerson[]) =>
    socialOuting(date, { people });

  it("divides the people named by the outings of the 30 days", () => {
    expect(
      averageGroupSize(
        [
          on(FRIDAY, [ROMAIN, SARAH, THOMAS]),
          on(addDays(FRIDAY, -2), []),
          on(addDays(FRIDAY, -5), [ZOE]),
          on(addDays(FRIDAY, -40), [ROMAIN, SARAH]),
        ],
        LAST_30_DAYS,
      ),
    ).toBeCloseTo(4 / 3);
  });

  it("has no average without an outing", () => {
    expect(averageGroupSize([], LAST_30_DAYS)).toBeNull();
  });
});
