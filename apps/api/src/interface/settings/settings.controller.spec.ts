import { apiErrorResponseSchema, settingsSchema } from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";

const NOON = new Date("2026-11-18T11:00:00Z");
const STATISTICS_FROM = unsafeCalendarDate(2026, 11, 2);

let settings: FakeSettingsRepository;
let api: TestApi;

beforeEach(async () => {
  settings = new FakeSettingsRepository();
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON),
    settings,
  });
});

afterEach(async () => {
  await api.app.close();
});

function issuesOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error.issues;
}

async function storedSettings() {
  return parseBody(
    await request(api.server).get("/api/settings").expect(200),
    settingsSchema,
  );
}

const CLASSIC = "classic";
const ATLAS = "atlas";

describe("GET /api/settings", () => {
  it("answers with the default theme and Atlas while nothing was chosen", async () => {
    const response = await request(api.server)
      .get("/api/settings")
      .expect(200)
      .expect("Content-Type", /json/);

    expect(parseBody(response, settingsSchema)).toEqual({
      themeId: "default",
      styleId: ATLAS,
      language: "en",
      drinksLayout: "tabs",
    });
  });
});

describe("PUT /api/settings", () => {
  it("stores the theme alone, keeps the rest and answers with the theme and the style", async () => {
    await settings.save({
      themeId: "default",
      styleId: "source",
      language: "en",
      drinksLayout: "tabs",
      statisticsFrom: STATISTICS_FROM,
    });

    const response = await request(api.server)
      .put("/api/settings")
      .send({ themeId: "default-dark" })
      .expect(200);

    const expected = {
      themeId: "default-dark",
      styleId: "source",
      language: "en",
      drinksLayout: "tabs",
    } as const;
    expect(parseBody(response, settingsSchema)).toEqual(expected);
    expect(await storedSettings()).toEqual(expected);
    expect(await settings.load()).toEqual({
      ...expected,
      statisticsFrom: STATISTICS_FROM,
    });
  });

  it("stores the layout of Drinks alone, reads it back, and refuses an unknown one", async () => {
    await settings.save({
      themeId: "default-dark",
      styleId: "studio",
      language: "fr",
      drinksLayout: "tabs",
      statisticsFrom: STATISTICS_FROM,
    });

    await request(api.server)
      .put("/api/settings")
      .send({ drinksLayout: "sidebar" })
      .expect(200);

    expect(await storedSettings()).toEqual({
      themeId: "default-dark",
      styleId: "studio",
      language: "fr",
      drinksLayout: "sidebar",
    });
    await request(api.server)
      .put("/api/settings")
      .send({ drinksLayout: "cards" })
      .expect(400);
    expect((await storedSettings()).drinksLayout).toBe("sidebar");
  });

  it("stores the style alone and keeps the theme", async () => {
    await settings.save({
      themeId: "default-dark",
      styleId: CLASSIC,
      language: "en",
      drinksLayout: "tabs",
      statisticsFrom: null,
    });

    const response = await request(api.server)
      .put("/api/settings")
      .send({ styleId: "source" })
      .expect(200);

    expect(parseBody(response, settingsSchema)).toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "en",
      drinksLayout: "tabs",
    });
  });

  it("stores the language alone and keeps the theme and the style", async () => {
    await settings.save({
      themeId: "default-dark",
      styleId: "source",
      language: "en",
      drinksLayout: "tabs",
      statisticsFrom: STATISTICS_FROM,
    });

    const response = await request(api.server)
      .put("/api/settings")
      .send({ language: "fr" })
      .expect(200);

    expect(parseBody(response, settingsSchema)).toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "fr",
      drinksLayout: "tabs",
    });
    expect(await settings.load()).toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "fr",
      drinksLayout: "tabs",
      statisticsFrom: STATISTICS_FROM,
    });
  });

  it.each(["de", "FR", "", "français"])(
    "refuses the language %j and keeps English",
    async (language) => {
      const response = await request(api.server)
        .put("/api/settings")
        .send({ language })
        .expect(400);

      expect(issuesOf(response).map((issue) => issue.path)).toEqual([
        "language",
      ]);
      expect((await storedSettings()).language).toBe("en");
    },
  );

  it("stores the theme and the style together", async () => {
    await request(api.server)
      .put("/api/settings")
      .send({ themeId: "default-dark", styleId: "source" })
      .expect(200);

    expect(await storedSettings()).toEqual({
      themeId: "default-dark",
      styleId: "source",
      language: "en",
      drinksLayout: "tabs",
    });
  });

  it("accepts a theme and a style it has never heard of, as long as they are slugs", async () => {
    await request(api.server)
      .put("/api/settings")
      .send({ themeId: "pixel-art-2", styleId: "studio" })
      .expect(200);

    expect(await storedSettings()).toEqual({
      themeId: "pixel-art-2",
      styleId: "studio",
      language: "en",
      drinksLayout: "tabs",
    });
  });

  it("accepts a theme of 40 characters and refuses one of 41", async () => {
    await request(api.server)
      .put("/api/settings")
      .send({ themeId: "a".repeat(40) })
      .expect(200);
    const refused = await request(api.server)
      .put("/api/settings")
      .send({ themeId: "a".repeat(41) })
      .expect(400);

    expect(issuesOf(refused).map((issue) => issue.path)).toEqual(["themeId"]);
    expect(await storedSettings()).toEqual({
      themeId: "a".repeat(40),
      styleId: ATLAS,
      language: "en",
      drinksLayout: "tabs",
    });
  });

  it.each(["Default Dark", "default_dark", "-dark", "dark-", "a--b", ""])(
    "refuses the theme %j, which is not a slug, and keeps the current one",
    async (themeId) => {
      const response = await request(api.server)
        .put("/api/settings")
        .send({ themeId })
        .expect(400);

      expect(issuesOf(response)).toEqual([
        {
          path: "themeId",
          message: "must be lower-case words joined by hyphens",
        },
      ]);
      expect(await storedSettings()).toEqual({
        themeId: "default",
        styleId: ATLAS,
        language: "en",
        drinksLayout: "tabs",
      });
    },
  );

  it.each(["Source", "source two", "", "a".repeat(41)])(
    "refuses the style %j and keeps the current settings",
    async (styleId) => {
      const response = await request(api.server)
        .put("/api/settings")
        .send({ themeId: "default-dark", styleId })
        .expect(400);

      expect(issuesOf(response).map((issue) => issue.path)).toEqual([
        "styleId",
      ]);
      expect(await storedSettings()).toEqual({
        themeId: "default",
        styleId: ATLAS,
        language: "en",
        drinksLayout: "tabs",
      });
    },
  );

  it("refuses an empty body, a theme that is not a text, and another field", async () => {
    const empty = await request(api.server)
      .put("/api/settings")
      .send({})
      .expect(400);
    const number = await request(api.server)
      .put("/api/settings")
      .send({ themeId: 7 })
      .expect(400);
    await request(api.server)
      .put("/api/settings")
      .send({ themeId: "default-dark", accent: "red" })
      .expect(400);

    expect(issuesOf(empty).map((issue) => issue.message)).toEqual([
      "must hold a theme, a style, a language or a layout of Drinks",
    ]);
    expect(issuesOf(number).map((issue) => issue.path)).toEqual(["themeId"]);
    expect(await storedSettings()).toEqual({
      themeId: "default",
      styleId: ATLAS,
      language: "en",
      drinksLayout: "tabs",
    });
  });
});
