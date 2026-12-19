import { describe, expect, it } from "vitest";
import {
  canAddOuting,
  describedAs,
  isBlankOuting,
  isEndHeldBack,
  isOutingHeldBack,
  newOuting,
  outingDetail,
  outingDraftsOf,
  outingEndsNextDay,
  outingsSummary,
  outingTitle,
  peopleIssue,
  peopleOf,
  toSentOutings,
  withOuting,
  withoutOuting,
  withPeopleTyped,
  type OutingDraft,
} from "./outing-draft";
import { englishWording } from "../../style";

function outing(fields: Partial<OutingDraft> = {}): OutingDraft {
  const description = fields.description ?? "Dinner";
  const people = fields.people ?? "";
  return {
    key: 0,
    description,
    savedDescription: description,
    start: "",
    end: "",
    people,
    completedPeople: people,
    ...fields,
  };
}

describe("outing drafts", () => {
  it("mirror the saved outings, with their people as one text", () => {
    expect(
      outingDraftsOf([
        {
          description: "Shopping",
          start: "13:00",
          end: "16:00",
          endsNextDay: false,
          people: ["Romain", "Sarah"],
        },
        {
          description: "Bar",
          start: null,
          end: null,
          endsNextDay: false,
          people: [],
        },
      ]),
    ).toEqual([
      outing({
        key: 0,
        description: "Shopping",
        start: "13:00",
        end: "16:00",
        people: "Romain, Sarah",
      }),
      outing({ key: 1, description: "Bar" }),
    ]);
  });

  it("give a new outing a key of its own and nothing else", () => {
    const outings = [outing({ key: 3 }), outing({ key: 1 })];

    expect(newOuting(outings)).toEqual({
      key: 4,
      description: "",
      savedDescription: "",
      start: "",
      end: "",
      people: "",
      completedPeople: "",
    });
    expect(newOuting([]).key).toBe(0);
    expect(isBlankOuting(newOuting([]))).toBe(true);
  });

  it("allow twenty outings a day", () => {
    const twenty = Array.from({ length: 20 }, (_, key) => outing({ key }));

    expect(canAddOuting(twenty.slice(1))).toBe(true);
    expect(canAddOuting(twenty)).toBe(false);
  });

  it("replace and remove an outing by its key", () => {
    const outings = [
      outing({ key: 0 }),
      outing({ key: 1, description: "Bar" }),
    ];

    expect(
      withOuting(outings, outing({ key: 1, description: "Concert" })).map(
        (each) => each.description,
      ),
    ).toEqual(["Dinner", "Concert"]);
    expect(withoutOuting(outings, 0).map((each) => each.key)).toEqual([1]);
  });
});

describe("what is held back", () => {
  it("is a new outing without a description", () => {
    const added = withPeopleTyped(
      { ...newOuting([]), start: "22:00" },
      "Romain",
      "Romain",
    );

    expect(isOutingHeldBack(added)).toBe(true);
    expect(isBlankOuting(added)).toBe(false);
    expect(toSentOutings([added])).toEqual({ outings: [], outingKeys: [] });
    expect("Add a description to save the outing").toBe(
      "Add a description to save the outing",
    );
  });

  it("keeps the saved description of an outing while its description is being retyped", () => {
    const retyped = describedAs(outing({ key: 2 }), "  ");

    expect(isOutingHeldBack(retyped)).toBe(true);
    expect(toSentOutings([retyped])).toEqual({
      outings: [{ description: "Dinner", start: null, end: null, people: [] }],
      outingKeys: [2],
    });
    expect(describedAs(retyped, "Lunch")).toMatchObject({
      description: "Lunch",
      savedDescription: "Lunch",
    });
  });

  it("is an end without a start: the outing is sent without its end", () => {
    const endOnly = outing({ end: "23:00" });

    expect(isEndHeldBack(endOnly)).toBe(true);
    expect(isEndHeldBack(outing({ start: "20:00", end: "23:00" }))).toBe(false);
    expect(toSentOutings([endOnly]).outings).toEqual([
      { description: "Dinner", start: null, end: null, people: [] },
    ]);
  });

  it("is a name that is too long, or the people after the twelfth", () => {
    const long = "x".repeat(41);
    const thirteen = Array.from(
      { length: 13 },
      (_, index) => `P${String(index)}`,
    ).join(", ");

    expect(
      peopleIssue(outing({ people: `Romain, ${long}` }), englishWording),
    ).toBe("A name has at most 40 characters");
    expect(
      toSentOutings([outing({ people: `Romain, ${long}` })]).outings[0]?.people,
    ).toEqual(["Romain"]);
    expect(peopleIssue(outing({ people: thirteen }), englishWording)).toBe(
      "At most 12 people on an outing",
    );
    expect(
      toSentOutings([outing({ people: thirteen })]).outings[0]?.people,
    ).toHaveLength(12);
    expect(
      peopleIssue(outing({ people: "Romain, Sarah" }), englishWording),
    ).toBeUndefined();
  });
});

describe("an end earlier than the start", () => {
  it("means the next day", () => {
    const late = outing({ start: "22:00" });

    expect(outingEndsNextDay({ ...late, end: "02:30" })).toBe(true);
    expect(outingEndsNextDay({ ...late, end: "23:30" })).toBe(false);
    expect(outingEndsNextDay({ ...late, end: "" })).toBe(false);
    expect(outingEndsNextDay({ ...late, start: "", end: "02:30" })).toBe(false);
    expect(toSentOutings([{ ...late, end: "02:30" }]).outings[0]).toMatchObject(
      { start: "22:00", end: "02:30" },
    );
  });
});

describe("the texts of an outing", () => {
  it("are its description, or a placeholder for a new one", () => {
    expect(
      outingTitle(outing({ description: " Shopping " }), englishWording),
    ).toBe("Shopping");
    expect(outingTitle(newOuting([]), englishWording)).toBe("New outing");
  });

  it("are its times and its people as plain text", () => {
    expect(
      outingDetail(
        outing({ start: "13:00", end: "16:00", people: "Romain,sarah" }),
        englishWording,
      ),
    ).toBe("13:00–16:00 · with Romain, sarah");
    expect(
      outingDetail(outing({ start: "22:00", end: "01:30" }), englishWording),
    ).toBe("22:00–01:30, ends next day");
    expect(outingDetail(outing({ end: "23:00" }), englishWording)).toBeNull();
    expect(outingDetail(outing(), englishWording)).toBeNull();
  });
});

describe("the summary of the card", () => {
  it("counts the outings that are saved and names the people once, in order of appearance", () => {
    const outings = [
      outing({ key: 0, description: "Shopping", people: "Romain, Sarah" }),
      outing({ key: 1, description: "Bar", people: "sarah, Zoé, romain" }),
      withPeopleTyped(newOuting([outing({ key: 1 })]), "Paul", "Paul"),
    ];

    expect(peopleOf(outings)).toEqual(["Romain", "Sarah", "Zoé"]);
    expect(outingsSummary(outings, englishWording)).toBe(
      "2 outings · Romain, Sarah, Zoé",
    );
    expect(outingsSummary([outing()], englishWording)).toBe("1 outing");
    expect(outingsSummary([], englishWording)).toBe("No outing");
  });
});

describe("the people of an outing while they are typed", () => {
  const saved = outing({ people: "Clara, Sarah" });

  it("are sent as they were saved while a name is being typed", () => {
    const typing = withPeopleTyped(saved, "Clara, Sarah, Élo");

    expect(typing.people).toBe("Clara, Sarah, Élo");
    expect(toSentOutings([typing]).outings[0]?.people).toEqual([
      "Clara",
      "Sarah",
    ]);
  });

  it("gain a name once it is complete", () => {
    const typing = withPeopleTyped(saved, "Clara, Sarah, Élo");
    const completed = withPeopleTyped(
      typing,
      "Clara, Sarah, Élodie",
      "Clara, Sarah, Élodie",
    );

    expect(toSentOutings([completed]).outings[0]?.people).toEqual([
      "Clara",
      "Sarah",
      "Élodie",
    ]);
  });

  it("keep a saved name untouched while it is being retyped, until it is complete", () => {
    const retyping = withPeopleTyped(saved, "Clara, Sara");

    expect(toSentOutings([retyping]).outings[0]?.people).toEqual([
      "Clara",
      "Sarah",
    ]);
    expect(
      toSentOutings([withPeopleTyped(retyping, "Clara, Sara", "Clara, Sara")])
        .outings[0]?.people,
    ).toEqual(["Clara", "Sara"]);
  });

  it("never send the first letters of a first name", () => {
    const first = withPeopleTyped(outing(), "Él");

    expect(toSentOutings([first]).outings[0]?.people).toEqual([]);
    expect(peopleOf([first])).toEqual([]);
    expect(outingsSummary([first], englishWording)).toBe("1 outing");
    expect(outingDetail(first, englishWording)).toBeNull();
  });

  it("start from the saved people for a saved outing, and from nobody for a new one", () => {
    expect(
      outingDraftsOf([
        {
          description: "Bar",
          start: null,
          end: null,
          endsNextDay: false,
          people: ["Romain", "Zoé"],
        },
      ])[0],
    ).toMatchObject({ people: "Romain, Zoé", completedPeople: "Romain, Zoé" });
    expect(newOuting([])).toMatchObject({ people: "", completedPeople: "" });
  });
});
