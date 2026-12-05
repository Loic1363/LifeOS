import { FakePlanRepository } from "../../../test/fake-plan-repository.js";
import { describe, expect, it } from "vitest";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.js";
import { FakeCalendarEventRepository } from "../../../test/fake-calendar-repositories.js";
import { FakeCalendarRepository } from "../../../test/fake-calendar-repositories.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FakeMilestonesRepository } from "../../../test/fake-milestones-repository.js";
import { FakeProfileRepository } from "../../../test/fake-profile-repository.js";
import { FakeRewardsRepository } from "../../../test/fake-rewards-repository.js";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  compareCalendarDates,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { sortWords } from "../../domain/learning/vocabulary-list.js";
import { wordsByEpisode } from "../../domain/learning/vocabulary-places.js";
import { normalizeTerm } from "../../domain/learning/vocabulary-term.js";
import {
  sightingCount,
  validateSense,
} from "../../domain/learning/vocabulary.js";
import { DemoDataSeeding } from "./demo-data-seeding.js";
import { summarizeDemoData } from "./demo-data-summary.js";
import { generateDemoLearning } from "./demo-learning.js";
import { DEMO_ENGLISH_BOOK } from "./demo-vocabulary-words.js";
import { generateDemoVocabulary } from "./demo-vocabulary.js";
import { generateDemoData } from "./generate-demo-data.js";

const TODAY = unsafeCalendarDate(2026, 11, 14);
const NOW = new Date("2026-11-14T18:00:00Z");

describe("demo vocabulary", () => {
  const learning = generateDemoLearning(TODAY);
  const words = generateDemoVocabulary(learning, TODAY);
  const senses = words.flatMap((word) => word.senses);
  const sightings = senses.flatMap((sense) => sense.sightings);

  it("holds 26 distinct words, one of them with two meanings", () => {
    expect(words).toHaveLength(26);
    expect(new Set(words.map((word) => normalizeTerm(word.term))).size).toBe(
      26,
    );
    expect(
      words.filter((word) => word.senses.length > 1).map((word) => word.term),
    ).toEqual(["work out"]);
  });

  it("holds only senses the vocabulary accepts, from the dictionary and own", () => {
    for (const sense of senses) {
      expect(validateSense(sense).ok).toBe(true);
      expect(sense.sightings.length).toBeGreaterThan(0);
    }
    expect(senses.filter((sense) => sense.source === "own")).toHaveLength(2);
  });

  it("was met only in watched episodes, on the day of their first viewing, never in the future", () => {
    for (const sighting of sightings) {
      expect(compareCalendarDates(sighting.day, TODAY)).toBeLessThanOrEqual(0);
      if (sighting.place.kind === "episode") {
        const { season, number } = sighting.place;
        const viewing = learning.series.viewings.find(
          (candidate) =>
            candidate.season === season && candidate.number === number,
        );
        expect(viewing?.day).toEqual(sighting.day);
      }
    }
  });

  it("was also met in the English book being read, on pages already reached", () => {
    const inBook = sightings.filter(
      (sighting) => sighting.place.kind === "book",
    );

    expect(inBook).toHaveLength(3);
    for (const sighting of inBook) {
      expect(sighting.place).toMatchObject({ title: DEMO_ENGLISH_BOOK });
      expect(
        sighting.place.kind === "book" ? sighting.place.page : 0,
      ).toBeLessThanOrEqual(142);
    }
  });

  it("is the same for the same day", () => {
    expect(generateDemoVocabulary(generateDemoLearning(TODAY), TODAY)).toEqual(
      words,
    );
  });
});

describe("DemoDataSeeding and vocabulary", () => {
  function seedingWith() {
    const calendarEvents = new FakeCalendarEventRepository();
    const store = createFakeLearningStore();
    return {
      store,
      seeding: new DemoDataSeeding(
        new FakeDayLogRepository(),
        new FakeGoalsRepository(),
        new FixedClock(NOW),
        new FakeGarminRecordRepository(),
        new FakeGarminSyncLog(),
        new FakeCalendarRepository(calendarEvents),
        calendarEvents,
        store.series,
        store.books,
        store.videos,
        store.vocabulary,
        new FakeGymRepository(),
        new FakeMilestonesRepository(),
        new FakeRewardsRepository(),
        new FakeSettingsRepository(),
        new FakeProfileRepository(),
        new FakePlanRepository(),
      ),
    };
  }

  it("writes every word with its senses and sightings, replacing the vocabulary", async () => {
    const { seeding, store } = seedingWith();
    const demo = generateDemoData(TODAY);
    const summary = summarizeDemoData(demo);

    await seeding.replaceEverythingWith(demo);
    await seeding.replaceEverythingWith(demo);

    const stored = await store.vocabulary.list();
    expect(stored).toHaveLength(summary.vocabulary.words);
    expect(stored.flatMap((word) => word.senses)).toHaveLength(
      summary.vocabulary.senses,
    );
    expect(stored.reduce((sum, word) => sum + sightingCount(word), 0)).toBe(
      summary.vocabulary.sightings,
    );
    expect(summary.vocabulary).toEqual({
      words: 26,
      senses: 27,
      sightings: 36,
    });
  });

  it("ties the words to the stored episodes and to the stored book", async () => {
    const { seeding, store } = seedingWith();
    await seeding.replaceEverythingWith(generateDemoData(TODAY));

    const stored = await store.vocabulary.list();
    const [series] = await store.series.list();
    const pilot = series?.episodes.find(
      (episode) => episode.season === 1 && episode.number === 1,
    );
    const workOut = stored.find((word) => word.term === "work out");
    const figureOut = stored.find((word) => word.term === "figure out");

    expect(
      wordsByEpisode(stored)
        .get(pilot?.id ?? 0)
        ?.map((word) => word.term),
    ).toEqual(["awkward", "branch", "downsizing", "prank", "stapler"]);
    expect(sortWords(stored, "most_met")[0]?.term).toBe("awkward");
    expect(workOut?.senses.map((sense) => sense.sightings.length)).toEqual([
      2, 1,
    ]);
    expect(
      figureOut?.senses[0]?.sightings.map(({ place }) => place.kind).sort(),
    ).toEqual(["book", "episode"]);
  });

  it("holds data once a word is stored", async () => {
    const { seeding, store } = seedingWith();
    expect(await seeding.holdsData()).toBe(false);

    await seeding.replaceEverythingWith(generateDemoData(TODAY));
    await store.series.removeAll();
    await store.books.removeAll();

    expect(await store.vocabulary.list()).toHaveLength(26);
    expect(await seeding.holdsData()).toBe(true);
  });
});
