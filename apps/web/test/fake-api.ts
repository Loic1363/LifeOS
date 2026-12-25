import {
  COFFEE_KCAL_PER_CUP,
  DEFAULT_KCAL_PER_100_ML,
  INSIGHT_AREAS,
  KCAL_PER_KG_BODY_WEIGHT,
  dayInputSchema,
  goalsSchema,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_PAGES_READ_DEFAULT,
  profileInputSchema,
  settingsInputSchema,
  type AlcoholFreeStretchResponse,
  type ArtworkManifestResponse,
  type CharacterResponse,
  type ApiErrorResponse,
  type ChartInsight,
  type CalendarDateText,
  type DayFields,
  type DayInput,
  type DayResponse,
  type DayTotals,
  type DrinkStatisticsResponse,
  type GoalsInput,
  type GoalsResponse,
  type InsightArea,
  type IsoWeekText,
  type LoggedWeight,
  type Outing,
  type OutingFields,
  type PeopleResponse,
  type PeopleSeenResponse,
  type ProfileResponse,
  type RecordsResponse,
  type RoadDayResponse,
  type RoadMapResponse,
  type ScoreHistoryResponse,
  type SocialResponse,
  type ScoreResponse,
  type SettingsResponse,
  type AboutResponse,
  type StatisticsInsightsResponse,
  type StatisticsPeriodDays,
  type StatisticsStartResponse,
  statisticsStartInputSchema,
  type StreakResponse,
  type WeekFigures,
  type WeekProgressResponse,
  type WeeklyTargetsResponse,
  type WeightPlanResponse,
  gainsShownRequestSchema,
  type AchievementsResponse,
  type CoinsResponse,
  type GainsResponse,
} from "@lifeos/contracts";
import { vi } from "vitest";
import {
  addDays,
  addWeeks,
  daysBetween,
  isoWeekOf,
  isoWeekStart,
} from "../src/data";
import { STATISTICS_START, noStatistics } from "./statistics-fixtures";
import { toDaySummary } from "../src/data/queries/saved-day";
import { foldName, namesOf } from "../src/ui/NamesField/names-entry";
import { FakeCalendarApi } from "./fake-calendar-api";
import {
  FakeFilesApi,
  FakeUploads,
  fakeXmlHttpRequestOf,
} from "./fake-files-api";
import { FakeGarminApi } from "./fake-garmin-api";
import { FakeChartsApi } from "./fake-charts-api";
import { FakeGymApi } from "./fake-gym-api";
import { FakePlansApi } from "./fake-plans-api";
import { FakeUpdatesApi } from "./fake-updates-api";
import { FakeLearningApi } from "./fake-learning-api";
import { NEW_CHARACTER, NO_ARTWORK_MANIFEST } from "./character-fixtures";
import { ACHIEVEMENTS, NO_COINS, NO_GAINS } from "./reward-fixtures";
import { emptyRoadDay } from "./road-fixtures";
import { EMPTY_SCORE } from "./score-fixtures";
import { emptySocial } from "./social-fixtures";

const ETHANOL_GRAMS_PER_MILLILITRE = 0.789;
const GRAMS_PER_UNIT = 10;
const DAYS_PER_WEEK = 7;
const ALCOHOL_FREE_WEEKS_LOOKBACK = 52;
const PEOPLE_SEEN_DAYS = 30;

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

export function emptyDrinkStatistics(
  date: CalendarDateText,
): DrinkStatisticsResponse {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  const previousYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  const previousLength = new Date(previousYear, previousMonth, 0).getDate();
  const previousStart = `${String(previousYear)}-${twoDigits(previousMonth)}`;
  return {
    date,
    lastAlcoholicDrink: null,
    month: {
      from: `${date.slice(0, 8)}01`,
      to: date,
      loggedDays: 0,
      alcoholFreeDays: 0,
      alcoholicDrinks: 0,
      alcoholUnits: 0,
      alcoholicKcal: 0,
      alcoholicBodyWeightKg: 0,
      sugaryKcal: 0,
      sugaryBodyWeightKg: 0,
    },
    previousMonth: {
      from: `${previousStart}-01`,
      to: `${previousStart}-${twoDigits(Math.min(day, previousLength))}`,
      alcoholicDrinks: 0,
      alcoholUnits: 0,
    },
    changes: {
      alcoholicDrinks: 0,
      alcoholicDrinksFraction: null,
      alcoholUnits: 0,
      alcoholUnitsFraction: null,
    },
    weightImpact: { monthKg: 0, withoutAlcohol: null, nextMonth: null },
    beerSinceNewYear: {
      from: `${String(year)}-01-01`,
      to: date,
      kcal: 0,
      bodyWeightKg: 0,
    },
  };
}

export interface RecordedRequest {
  readonly method: string;
  readonly path: string;
  readonly query: string;
  readonly body: unknown;
}

type PlannedCorridor = Pick<WeightPlanResponse, "plan" | "points" | "status"> &
  Partial<
    Pick<
      WeightPlanResponse,
      "headline" | "corridorToday" | "trend" | "nextThreshold"
    >
  >;

const NO_TREND: WeightPlanResponse["trend"] = {
  position: null,
  kgPerWeek: null,
  projectedDate: null,
  daysFromTargetDate: null,
  points: [],
};

const HEADLINE_WITHOUT_TREND: WeightPlanResponse["headline"] = {
  code: "not_enough_data",
  tone: "neutral",
};

function totalsOf(fields: DayFields): DayTotals {
  const volumeMlByType = { water: 0, soda: 0, beer: 0, wine: 0, spirits: 0 };
  const alcoholicDrinksByType = { beer: 0, wine: 0, spirits: 0 };
  let coffeeCups = 0;
  let alcoholGrams = 0;
  let drinksKcal = 0;
  let alcoholicKcal = 0;
  for (const serving of fields.drinks) {
    if (serving.type === "coffee") {
      coffeeCups += serving.quantity;
      drinksKcal += serving.quantity * COFFEE_KCAL_PER_CUP;
      continue;
    }
    const volume = serving.sizeMl * serving.quantity;
    volumeMlByType[serving.type] += volume;
    const kcal = (volume * DEFAULT_KCAL_PER_100_ML[serving.type]) / 100;
    drinksKcal += kcal;
    if (serving.abvPercent !== null) {
      alcoholicDrinksByType[serving.type] += serving.quantity;
      alcoholicKcal += kcal;
      alcoholGrams +=
        ((volume * serving.abvPercent) / 100) * ETHANOL_GRAMS_PER_MILLILITRE;
    }
  }
  return {
    volumeMlByType,
    coffeeCups,
    alcoholicDrinks:
      alcoholicDrinksByType.beer +
      alcoholicDrinksByType.wine +
      alcoholicDrinksByType.spirits,
    alcoholicDrinksByType,
    alcoholGrams,
    alcoholUnits: alcoholGrams / GRAMS_PER_UNIT,
    drinksKcal,
    drinksBodyWeightKg: drinksKcal / KCAL_PER_KG_BODY_WEIGHT,
    alcoholicKcal,
    sugaryKcal: drinksKcal - alcoholicKcal,
  };
}

function isLogged(fields: DayFields): boolean {
  return (
    (fields.weightKg !== null && !fields.weightEstimated) ||
    fields.drinks.length > 0 ||
    fields.outings.length > 0 ||
    fields.mood !== null ||
    fields.energy !== null ||
    fields.memo !== null
  );
}

function toOuting(fields: OutingFields): Outing {
  return {
    description: fields.description.trim(),
    start: fields.start,
    end: fields.end,
    endsNextDay:
      fields.start !== null && fields.end !== null && fields.end < fields.start,
    people: [...namesOf(fields.people.join(","))],
  };
}

export function dayResponse(
  date: CalendarDateText,
  input: DayInput = {},
): DayResponse {
  const fields = dayInputSchema.parse(input);
  const memo = fields.memo?.trim() ?? "";
  const tidy = { ...fields, memo: memo === "" ? null : memo };
  return {
    date,
    ...tidy,
    outings: fields.outings.map(toOuting),
    logged: isLogged(tidy),
    totals: totalsOf(tidy),
  };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function validationFailure(
  issues: readonly { path: string; message: string }[],
): ApiErrorResponse {
  return {
    error: {
      code: "validation_failed",
      message: "The request is invalid",
      issues: [...issues],
    },
  };
}

const NOT_FOUND: ApiErrorResponse = {
  error: {
    code: "not_found",
    message: "The requested resource does not exist",
    issues: [],
  },
};

const INTERNAL_ERROR: ApiErrorResponse = {
  error: {
    code: "internal_error",
    message: "Something went wrong",
    issues: [],
  },
};

const NO_CONTENT_STATUS = 204;

const NO_CORRIDOR: PlannedCorridor = { plan: null, points: [], status: null };

export class FakeApi {
  readonly requests: RecordedRequest[] = [];
  defaultDay: CalendarDateText;
  streak: StreakResponse = { current: 0, longest: 0 };
  records: RecordsResponse = {
    longestRun: null,
    bestSleep: null,
    longestStreak: null,
    lowestWeight: null,
    mostSteps: null,
    bestRunningWeek: null,
    mostGymSessions: null,
  };
  score: ScoreResponse = EMPTY_SCORE;
  scoreHistory: ScoreHistoryResponse = { weeks: [] };
  social: SocialResponse | null = null;
  goals: GoalsResponse = goalsSchema.parse({});
  roadDays: Readonly<Record<CalendarDateText, RoadDayResponse>> = {};
  roadConfigured = false;
  roadFails = false;
  roadMap: RoadMapResponse = { state: "missing" };
  weeklyTargets: WeeklyTargetsResponse | null = null;
  corridor: PlannedCorridor = NO_CORRIDOR;
  drinkStatistics: DrinkStatisticsResponse | null = null;
  alcoholFreeStretch: AlcoholFreeStretchResponse | null = null;
  offline = false;
  insights: Partial<Record<InsightArea, readonly ChartInsight[]>> = {};
  insightsUnavailable = false;
  statistics: (
    asked: StatisticsPeriodDays | null,
  ) => StatisticsInsightsResponse = noStatistics;
  readings: Readonly<Record<string, (query: URLSearchParams) => unknown>> = {};
  statisticsStart: StatisticsStartResponse = {
    chosen: null,
    firstDay: STATISTICS_START,
    from: STATISTICS_START,
  };
  statisticsStartRefused = false;
  statisticsUnavailable = false;
  character: CharacterResponse = NEW_CHARACTER;
  characterUnavailable = false;
  achievements: AchievementsResponse = { ...ACHIEVEMENTS, achievements: [] };
  achievementsUnavailable = false;
  coins: CoinsResponse = NO_COINS;
  coinsUnavailable = false;
  gains: GainsResponse = NO_GAINS;
  artwork: ArtworkManifestResponse = NO_ARTWORK_MANIFEST;
  about: AboutResponse = {
    version: "0.1.0",
    releaseDate: "2026-11-17",
    commit: "0123456789abcdef0123456789abcdef01234567",
    migration: { latest: "20261120190000_files_quick_access", applied: 17 },
    timeZone: "Europe/Brussels",
    lastBackup: {
      name: "lifeos-2026-11-18T02-30-00Z-daily",
      kind: "daily",
      createdAt: "2026-11-18T02:30:00.000Z",
      sizeBytes: 3_250_000,
    },
    backupStale: false,
  };
  aboutUnavailable = false;
  drinksLayout: SettingsResponse["drinksLayout"] = "tabs";
  settings: Pick<SettingsResponse, "themeId" | "styleId"> = {
    themeId: "default",
    styleId: "classic",
  };
  language: SettingsResponse["language"] = "en";
  settingsSaveFails = false;
  settingsSaves = 0;
  profile: ProfileResponse = {
    displayName: "Loïc",
    birthDate: null,
    heightCm: null,
    age: null,
    photoUrl: null,
  };
  profileAgeOnSave: number | null = null;
  photoUploads: Blob[] = [];
  readonly garmin = new FakeGarminApi();
  readonly calendar = new FakeCalendarApi();
  readonly learning = new FakeLearningApi(() => this.defaultDay);
  readonly gym = new FakeGymApi(() => this.defaultDay);
  readonly charts = new FakeChartsApi();
  readonly plans = new FakePlansApi(() => this.defaultDay);
  readonly files = new FakeFilesApi();
  readonly updates = new FakeUpdatesApi();
  readonly uploads = new FakeUploads();
  private readonly days = new Map<CalendarDateText, DayResponse>();
  private held: (() => void)[] | null = null;

  constructor(defaultDay: CalendarDateText) {
    this.defaultDay = defaultDay;
    this.calendar.routinesOf = () => this.plans.plans;
    this.calendar.settledRoutines = () => this.plans.settled;
  }

  install(): void {
    vi.stubGlobal(
      "fetch",
      (input: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
        this.answer(input instanceof Request ? input.url : String(input), init),
    );
    vi.stubGlobal(
      "XMLHttpRequest",
      fakeXmlHttpRequestOf((url, init) => this.answer(url, init), this.uploads),
    );
  }

  setDay(date: CalendarDateText, input: DayInput): void {
    this.days.set(date, dayResponse(date, input));
  }

  setGoals(input: GoalsInput): void {
    this.goals = goalsSchema.parse(input);
  }

  day(date: CalendarDateText): DayResponse {
    return this.days.get(date) ?? dayResponse(date);
  }

  holdAnswers(): void {
    this.held = [];
  }

  releaseAnswers(): void {
    const waiting = this.held ?? [];
    this.held = null;
    for (const release of waiting) {
      release();
    }
  }

  requestsTo(method: string, path?: string): readonly RecordedRequest[] {
    return this.requests.filter(
      (request) =>
        request.method === method &&
        (path === undefined || request.path === path),
    );
  }

  lastSavedBody(): unknown {
    return this.requestsTo("PUT").at(-1)?.body;
  }

  private async answer(url: string, init?: RequestInit): Promise<Response> {
    const { pathname, searchParams } = new URL(url, "http://localhost");
    const method = init?.method ?? "GET";
    const body: unknown =
      typeof init?.body === "string"
        ? JSON.parse(init.body)
        : init?.body instanceof Blob
          ? init.body
          : undefined;
    this.requests.push({
      method,
      path: pathname,
      query: searchParams.toString(),
      body,
    });
    if (this.held !== null) {
      const held = this.held;
      await new Promise<void>((release) => {
        held.push(release);
      });
    }
    if (this.offline) {
      throw new TypeError("Failed to fetch");
    }
    return this.route(method, pathname, searchParams, body);
  }

  private route(
    method: string,
    pathname: string,
    query: URLSearchParams,
    body: unknown,
  ): Response {
    const path = pathname.replace(/^\/api/, "");
    const garminAnswer = this.garmin.route(method, path, query);
    if (garminAnswer !== null) {
      return json(garminAnswer.status, garminAnswer.body);
    }
    const calendarAnswer = this.calendar.route(method, path, query, body);
    if (calendarAnswer !== null) {
      return calendarAnswer.status === NO_CONTENT_STATUS
        ? new Response(null, { status: NO_CONTENT_STATUS })
        : json(calendarAnswer.status, calendarAnswer.body);
    }
    const gymAnswer = this.gym.route(method, path, query, body);
    if (gymAnswer !== null) {
      return gymAnswer.status === NO_CONTENT_STATUS
        ? new Response(null, { status: NO_CONTENT_STATUS })
        : json(gymAnswer.status, gymAnswer.body);
    }
    const chartsAnswer = this.charts.route(method, path, body);
    if (chartsAnswer !== null) {
      return chartsAnswer.status === NO_CONTENT_STATUS
        ? new Response(null, { status: NO_CONTENT_STATUS })
        : json(chartsAnswer.status, chartsAnswer.body);
    }
    const plansAnswer = this.plans.route(method, path, query, body);
    if (plansAnswer !== null) {
      return json(plansAnswer.status, plansAnswer.body);
    }
    const learningAnswer = this.learning.route(method, path, query, body);
    if (learningAnswer !== null) {
      return learningAnswer.status === NO_CONTENT_STATUS
        ? new Response(null, { status: NO_CONTENT_STATUS })
        : json(learningAnswer.status, learningAnswer.body);
    }
    const filesAnswer = this.files.route(method, path, query, body);
    if (filesAnswer !== null) {
      return filesAnswer.status === NO_CONTENT_STATUS
        ? new Response(null, { status: NO_CONTENT_STATUS })
        : json(filesAnswer.status, filesAnswer.body);
    }
    const updatesAnswer = this.updates.route(method, path, body);
    if (updatesAnswer !== null) {
      return json(updatesAnswer.status, updatesAnswer.body);
    }
    if (method === "GET" && path === "/days/default") {
      return json(200, { date: this.defaultDay });
    }
    if (method === "GET" && path === "/days") {
      return this.summaries(query.get("from") ?? "", query.get("to") ?? "");
    }
    if (method === "GET" && path === "/streak") {
      return json(200, this.streak);
    }
    if (method === "GET" && path === "/records") {
      return json(200, this.records);
    }
    if (method === "GET" && path === "/alcohol-free-stretch") {
      return json(200, this.alcoholFreeStretch ?? this.recordedStretch());
    }
    if (method === "GET" && path === "/score") {
      return json(200, this.score);
    }
    if (method === "GET" && path === "/score/history") {
      return json(200, this.scoreHistory);
    }
    if (method === "GET" && path === "/milestones/character") {
      return this.characterUnavailable
        ? json(500, INTERNAL_ERROR)
        : json(200, this.character);
    }
    if (method === "GET" && path === "/milestones/achievements") {
      return this.achievementsUnavailable
        ? json(500, INTERNAL_ERROR)
        : json(200, this.achievements);
    }
    if (method === "GET" && path === "/milestones/coins") {
      return this.coinsUnavailable
        ? json(500, INTERNAL_ERROR)
        : json(200, this.coins);
    }
    if (method === "GET" && path === "/milestones/gains") {
      return json(200, this.gains);
    }
    if (method === "POST" && path === "/milestones/gains/shown") {
      const shown = gainsShownRequestSchema.parse(body);
      this.gains = {
        ...this.gains,
        history: shown.history ? null : this.gains.history,
        gains: this.gains.gains.filter((gain) => !shown.ids.includes(gain.id)),
      };
      return new Response(null, { status: NO_CONTENT_STATUS });
    }
    if (method === "GET" && path === "/artwork") {
      return json(200, this.artwork);
    }
    if (method === "GET" && path === "/people") {
      return json(200, this.people());
    }
    if (method === "GET" && path === "/social") {
      return json(
        200,
        this.social ?? emptySocial(query.get("date") ?? this.defaultDay),
      );
    }
    if (method === "GET" && path === "/people/seen") {
      return json(200, this.peopleSeen(query.get("date") ?? this.defaultDay));
    }
    const insightArea = INSIGHT_AREAS.find(
      (area) => path === `/insights/${area}`,
    );
    if (method === "GET" && insightArea !== undefined) {
      return this.insightsUnavailable
        ? json(500, INTERNAL_ERROR)
        : json(200, {
            area: insightArea,
            date: query.get("date") ?? this.defaultDay,
            charts: this.insights[insightArea] ?? [],
          });
    }
    if (method === "GET" && path === "/statistics/insights") {
      return this.statisticsUnavailable
        ? json(500, INTERNAL_ERROR)
        : json(
            200,
            this.statistics(
              query.has("days")
                ? (Number(query.get("days")) as StatisticsPeriodDays)
                : null,
            ),
          );
    }
    if (method === "GET" && path in this.readings) {
      const answer = this.readings[path]?.(query);
      return this.statisticsUnavailable || answer === undefined
        ? json(500, INTERNAL_ERROR)
        : json(200, answer);
    }
    if (method === "GET" && path === "/statistics/start") {
      return json(200, this.statisticsStart);
    }
    if (method === "PUT" && path === "/statistics/start") {
      return this.replaceStatisticsStart(body);
    }
    if (method === "GET" && path === "/about") {
      return this.aboutUnavailable
        ? json(500, INTERNAL_ERROR)
        : json(200, this.about);
    }
    if (method === "GET" && path === "/settings") {
      return json(200, this.settingsAnswer());
    }
    if (method === "PUT" && path === "/settings") {
      return this.replaceSettings(body);
    }
    if (method === "GET" && path === "/profile") {
      return json(200, this.profile);
    }
    if (method === "PUT" && path === "/profile") {
      return this.replaceProfile(body);
    }
    if (method === "PUT" && path === "/profile/photo") {
      return this.changePhoto(body);
    }
    if (method === "DELETE" && path === "/profile/photo") {
      this.profile = { ...this.profile, photoUrl: null };
      return json(200, this.profile);
    }
    if (method === "GET" && path === "/goals") {
      return json(200, this.goals);
    }
    if (method === "PUT" && path === "/goals") {
      return this.replaceGoals(body);
    }
    if (method === "GET" && path === "/weights") {
      return json(200, {
        weights: this.weights(query.get("from") ?? "", query.get("to") ?? ""),
      });
    }
    if (method === "GET" && path === "/weight-plan") {
      return json(200, this.weightPlan());
    }
    const roadDate = /^\/road\/day\/(.+)$/.exec(path)?.[1];
    if (method === "GET" && roadDate !== undefined) {
      return this.roadFails
        ? json(500, INTERNAL_ERROR)
        : json(200, this.roadDay(roadDate));
    }
    if (method === "GET" && path === "/road/map") {
      return json(200, this.roadMap);
    }
    if (method === "GET" && path === "/weeks") {
      return json(200, {
        weeks: this.weekRange(query.get("from") ?? "", query.get("to") ?? ""),
      });
    }
    const targetsWeek = /^\/weeks\/([^/]+)\/targets$/.exec(path)?.[1];
    if (method === "GET" && targetsWeek !== undefined) {
      return json(
        200,
        this.weeklyTargetsOf(targetsWeek, query.get("through") ?? undefined),
      );
    }
    const week = /^\/weeks\/(.+)$/.exec(path)?.[1];
    if (method === "GET" && week !== undefined) {
      return json(
        200,
        this.weekProgress(week, query.get("through") ?? undefined),
      );
    }
    const statisticsDay = /^\/drink-statistics\/(\d{4}-\d{2}-\d{2})$/.exec(
      path,
    )?.[1];
    if (method === "GET" && statisticsDay !== undefined) {
      return json(
        200,
        this.drinkStatistics ?? emptyDrinkStatistics(statisticsDay),
      );
    }
    const date = /^\/days\/(\d{4}-\d{2}-\d{2})$/.exec(path)?.[1];
    if (date === undefined) {
      return json(404, NOT_FOUND);
    }
    if (date > this.defaultDay) {
      return json(
        400,
        validationFailure([
          { path: "date", message: "must not be in the future" },
        ]),
      );
    }
    if (method === "GET") {
      return json(200, this.day(date));
    }
    if (method === "PUT") {
      return this.replaceDay(date, body);
    }
    return json(404, NOT_FOUND);
  }

  private recordedStretch(): AlcoholFreeStretchResponse {
    const latest = [...this.days.values()]
      .flatMap(({ date, drinkTimes }) =>
        [...drinkTimes.beer, ...drinkTimes.wine, ...drinkTimes.spirits].map(
          (instant) => ({ date, instant }),
        ),
      )
      .sort((left, right) => left.instant.localeCompare(right.instant))
      .at(-1);
    return latest === undefined
      ? { state: "no_data" }
      : {
          state: "counting",
          currentStretchStart: latest.instant,
          countedFrom: "last_drink",
          lastDrinkDay: latest.date,
          longestStretch: { start: latest.instant, end: null },
        };
  }

  private replaceDay(date: CalendarDateText, body: unknown): Response {
    const parsed = dayInputSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        400,
        validationFailure(
          parsed.error.issues.map((issue) => ({
            path: issue.path.map(String).join("."),
            message: issue.message,
          })),
        ),
      );
    }
    const saved = this.withKnownSpellings(dayResponse(date, parsed.data));
    if (saved.logged) {
      this.days.set(date, saved);
    } else {
      this.days.delete(date);
    }
    return json(200, saved);
  }

  private knownNames(): readonly string[] {
    const days = [...this.days.values()].sort((left, right) =>
      left.date.localeCompare(right.date),
    );
    return namesOf(
      days
        .flatMap((day) => day.outings.flatMap((outing) => outing.people))
        .join(","),
    );
  }

  private withKnownSpellings(day: DayResponse): DayResponse {
    const spellings = [
      ...this.knownNames(),
      ...day.outings.flatMap((outing) => outing.people),
    ];
    const known = new Map<string, string>();
    for (const name of spellings) {
      if (!known.has(foldName(name))) {
        known.set(foldName(name), name);
      }
    }
    return {
      ...day,
      outings: day.outings.map((outing) => ({
        ...outing,
        people: outing.people.map((name) => known.get(foldName(name)) ?? name),
      })),
    };
  }

  private people(): PeopleResponse {
    return {
      people: [...this.knownNames()]
        .sort((left, right) => left.localeCompare(right, "en"))
        .map((name, index) => ({ id: index + 1, name })),
    };
  }

  private peopleSeen(date: CalendarDateText): PeopleSeenResponse {
    const from = addDays(date, 1 - PEOPLE_SEEN_DAYS);
    const counts = new Map<string, { name: string; outings: number }>();
    for (const day of this.daysWithin(from, date)) {
      for (const outing of day.outings) {
        for (const name of outing.people) {
          const seen = counts.get(foldName(name)) ?? { name, outings: 0 };
          counts.set(foldName(name), { ...seen, outings: seen.outings + 1 });
        }
      }
    }
    return {
      from,
      to: date,
      people: [...counts.values()].sort(
        (left, right) =>
          right.outings - left.outings ||
          left.name.localeCompare(right.name, "en"),
      ),
    };
  }

  private replaceSettings(body: unknown): Response {
    this.settingsSaves += 1;
    const parsed = settingsInputSchema.safeParse(body);
    if (this.settingsSaveFails || !parsed.success) {
      return this.settingsSaveFails
        ? json(500, INTERNAL_ERROR)
        : json(
            400,
            validationFailure([
              { path: "themeId", message: "must be a theme identifier" },
            ]),
          );
    }
    this.settings = {
      themeId: parsed.data.themeId ?? this.settings.themeId,
      styleId: parsed.data.styleId ?? this.settings.styleId,
    };
    this.language = parsed.data.language ?? this.language;
    this.drinksLayout = parsed.data.drinksLayout ?? this.drinksLayout;
    return json(200, this.settingsAnswer());
  }

  private settingsAnswer(): SettingsResponse {
    return {
      ...this.settings,
      language: this.language,
      drinksLayout: this.drinksLayout,
    };
  }

  private replaceProfile(body: unknown): Response {
    const parsed = profileInputSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        400,
        validationFailure(
          parsed.error.issues.map((issue) => ({
            path: issue.path.map(String).join("."),
            message: issue.message,
          })),
        ),
      );
    }
    this.profile = {
      ...this.profile,
      ...parsed.data,
      age: parsed.data.birthDate === null ? null : this.profileAgeOnSave,
    };
    return json(200, this.profile);
  }

  private changePhoto(body: unknown): Response {
    if (!(body instanceof Blob)) {
      return json(
        400,
        validationFailure([
          { path: "photo", message: "must be a JPEG, PNG or WebP image" },
        ]),
      );
    }
    this.photoUploads.push(body);
    this.profile = {
      ...this.profile,
      photoUrl: `/api/profile/photos/${String(this.photoUploads.length)}`,
    };
    return json(200, this.profile);
  }

  private replaceStatisticsStart(body: unknown): Response {
    if (this.statisticsStartRefused) {
      return json(500, INTERNAL_ERROR);
    }
    const { date } = statisticsStartInputSchema.parse(body);
    this.statisticsStart = {
      ...this.statisticsStart,
      chosen: date,
      from: date ?? this.statisticsStart.firstDay ?? this.defaultDay,
    };
    return json(200, this.statisticsStart);
  }

  private replaceGoals(body: unknown): Response {
    const parsed = goalsSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        400,
        validationFailure(
          parsed.error.issues.map((issue) => ({
            path: issue.path.map(String).join("."),
            message: issue.message,
          })),
        ),
      );
    }
    this.goals = parsed.data;
    return json(200, this.goals);
  }

  private summaries(from: CalendarDateText, to: CalendarDateText): Response {
    const days = [];
    for (let date = from; date <= to; date = addDays(date, 1)) {
      days.push(toDaySummary(this.day(date)));
    }
    return json(200, { days });
  }

  private weights(
    from: CalendarDateText,
    to: CalendarDateText,
  ): readonly LoggedWeight[] {
    return [...this.days.values()]
      .filter((day) => day.date >= from && day.date <= to)
      .flatMap((day) =>
        day.weightKg === null
          ? []
          : [
              {
                date: day.date,
                weightKg: day.weightKg,
                estimated: day.weightEstimated,
              },
            ],
      )
      .sort((left, right) => left.date.localeCompare(right.date));
  }

  private weightPlan(): WeightPlanResponse {
    const weights = this.weights("0000-01-01", this.defaultDay);
    const start = weights.at(0) ?? null;
    const latest = weights.at(-1) ?? null;
    const targetWeightKg = this.goals.targetWeightKg;
    const progress =
      start === null ||
      latest === null ||
      targetWeightKg === null ||
      start.weightKg === targetWeightKg
        ? null
        : (start.weightKg - latest.weightKg) /
          (start.weightKg - targetWeightKg);
    return {
      headline: this.corridor.plan === null ? null : HEADLINE_WITHOUT_TREND,
      corridorToday: null,
      trend: NO_TREND,
      nextThreshold: null,
      ...this.corridor,
      journey: {
        startDate: start?.date ?? null,
        startWeightKg: start?.weightKg ?? null,
        latestDate: latest?.date ?? null,
        latestWeightKg: latest?.weightKg ?? null,
        targetWeightKg,
        progress,
      },
    };
  }

  private daysWithin(
    from: CalendarDateText,
    to: CalendarDateText,
  ): readonly DayResponse[] {
    return [...this.days.values()].filter(
      (day) => day.date >= from && day.date <= to,
    );
  }

  private weightBefore(date: CalendarDateText): number | null {
    return (
      this.weights("0000-01-01", addDays(date, -1)).at(-1)?.weightKg ?? null
    );
  }

  private figures(from: CalendarDateText, to: CalendarDateText): WeekFigures {
    const days = this.daysWithin(from, to);
    const startWeight = this.weightBefore(from);
    const endWeight = this.weights(from, to).at(-1)?.weightKg ?? null;
    const sumOf = (measure: (totals: DayTotals) => number): number =>
      days.reduce((sum, day) => sum + measure(day.totals), 0);
    return {
      drinks: sumOf((totals) => totals.alcoholicDrinks),
      beerMl: sumOf((totals) => totals.volumeMlByType.beer),
      alcoholFreeDays: days.filter(
        (day) => day.logged && day.totals.alcoholicDrinks === 0,
      ).length,
      alcoholUnits: sumOf((totals) => totals.alcoholUnits),
      alcoholicKcal: sumOf((totals) => totals.alcoholicKcal),
      drinksKcal: sumOf((totals) => totals.drinksKcal),
      weightChangeKg:
        startWeight === null || endWeight === null
          ? null
          : endWeight - startWeight,
      loggedDays: days.length,
    };
  }

  private alcoholFreeWeeksInARow(from: CalendarDateText): number {
    let count = 0;
    for (
      let start = from;
      count <= ALCOHOL_FREE_WEEKS_LOOKBACK;
      start = addDays(start, -DAYS_PER_WEEK)
    ) {
      const week = this.figures(start, addDays(start, DAYS_PER_WEEK - 1));
      if (week.loggedDays === 0 || week.drinks > 0) {
        break;
      }
      count += 1;
    }
    return count;
  }

  private weekRange(
    from: IsoWeekText,
    to: IsoWeekText,
  ): readonly WeekProgressResponse[] {
    const weeks = [];
    for (let week = from; week <= to; week = addWeeks(week, 1)) {
      weeks.push(this.weekProgress(week));
    }
    return weeks;
  }

  private roadDay(date: CalendarDateText): RoadDayResponse {
    return this.roadConfigured
      ? (this.roadDays[date] ?? emptyRoadDay(date))
      : { state: "not_configured", date };
  }

  private weeklyTargetsOf(
    isoWeek: IsoWeekText,
    through?: CalendarDateText,
  ): WeeklyTargetsResponse {
    if (this.weeklyTargets !== null) {
      return this.weeklyTargets;
    }
    const progress = this.weekProgress(isoWeek, through);
    const runningKm = this.goals.weeklyRunningKm;
    return {
      isoWeek,
      from: progress.from,
      to: progress.to,
      through: progress.comparison.to,
      targets: [
        {
          key: "gym",
          amount: 0,
          target: this.goals.weeklyGymSessions ?? WEEKLY_GYM_SESSIONS_DEFAULT,
        },
        {
          key: "englishEpisodes",
          amount: 0,
          target:
            this.goals.weeklyEnglishEpisodes ?? WEEKLY_ENGLISH_EPISODES_DEFAULT,
        },
        {
          key: "reading",
          amount: 0,
          target: this.goals.weeklyPagesRead ?? WEEKLY_PAGES_READ_DEFAULT,
        },
        {
          key: "alcoholFreeDays",
          amount: progress.alcohol.alcoholFreeDays,
          target:
            this.goals.weeklyAlcoholFreeDays ??
            WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
        },
        ...(runningKm === null || runningKm <= 0
          ? []
          : [{ key: "running" as const, amount: 0, target: runningKm }]),
      ],
      drinks: {
        count: progress.alcohol.drinks,
        limit: this.goals.weeklyDrinkLimit ?? WEEKLY_DRINK_LIMIT_DEFAULT,
      },
    };
  }

  private weekProgress(
    isoWeek: IsoWeekText,
    requestedThrough?: CalendarDateText,
  ): WeekProgressResponse {
    const from = isoWeekStart(isoWeek);
    const to = addDays(from, DAYS_PER_WEEK - 1);
    const inProgress = from <= this.defaultDay && this.defaultDay <= to;
    const through = inProgress ? (requestedThrough ?? this.defaultDay) : to;
    const previousFrom = addDays(from, -DAYS_PER_WEEK);
    const previousTo = addDays(through, -DAYS_PER_WEEK);
    const whole = this.figures(from, to);
    const current = this.figures(from, through);
    const previous = this.figures(previousFrom, previousTo);
    const limitDrinks = this.goals.weeklyDrinkLimit;
    const targetChangeKg = this.goals.weeklyWeightChangeKg;
    const alcoholChange = current.alcoholUnits - previous.alcoholUnits;
    const days = daysBetween(from, through) + 1;
    return {
      isoWeek,
      from,
      to,
      loggedDays: whole.loggedDays,
      alcohol: {
        drinks: whole.drinks,
        limitDrinks,
        overLimit: limitDrinks === null ? null : whole.drinks > limitDrinks,
        beerMl: whole.beerMl,
        unitsUsed: whole.alcoholUnits,
        alcoholFreeDays: whole.alcoholFreeDays,
        alcoholFreeDaysTarget: this.goals.weeklyAlcoholFreeDays,
        alcoholFreeWeeksInARow: this.alcoholFreeWeeksInARow(from),
      },
      weight: {
        startWeightKg: this.weightBefore(from),
        endWeightKg: this.weights(from, to).at(-1)?.weightKg ?? null,
        changeKg: whole.weightChangeKg,
        targetChangeKg,
        differenceKg:
          whole.weightChangeKg === null || targetChangeKg === null
            ? null
            : whole.weightChangeKg - targetChangeKg,
      },
      drinksEnergy: {
        kcal: whole.drinksKcal,
        bodyWeightKg: whole.drinksKcal / KCAL_PER_KG_BODY_WEIGHT,
        alcoholicKcal: whole.alcoholicKcal,
        alcoholicBodyWeightKg: whole.alcoholicKcal / KCAL_PER_KG_BODY_WEIGHT,
        sugaryKcal: whole.drinksKcal - whole.alcoholicKcal,
      },
      comparison: {
        from,
        to: through,
        days,
        complete: days === DAYS_PER_WEEK,
        current,
        previous: {
          isoWeek: isoWeekOf(previousFrom),
          from: previousFrom,
          to: previousTo,
          ...previous,
        },
        changes: {
          drinks: current.drinks - previous.drinks,
          alcoholicKcal: current.alcoholicKcal - previous.alcoholicKcal,
          alcoholUnits: alcoholChange,
          alcoholUnitsFraction:
            previous.alcoholUnits === 0
              ? null
              : alcoholChange / previous.alcoholUnits,
          drinksKcal: current.drinksKcal - previous.drinksKcal,
          weightChangeKg:
            current.weightChangeKg === null || previous.weightChangeKg === null
              ? null
              : current.weightChangeKg - previous.weightChangeKg,
          loggedDays: current.loggedDays - previous.loggedDays,
        },
      },
    };
  }
}
