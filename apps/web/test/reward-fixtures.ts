import type {
  AchievementsResponse,
  CharacterMissions,
  CoinsResponse,
  GainsResponse,
} from "@lifeos/contracts";

export const NO_MISSIONS: CharacterMissions = {
  day: {
    period: "day",
    periodStart: "2026-11-11",
    missions: [],
    bonus: { coins: 25, earned: false },
  },
  week: {
    period: "week",
    periodStart: "2026-11-09",
    missions: [],
    bonus: { coins: 100, earned: false },
  },
};

export const MISSIONS: CharacterMissions = {
  day: {
    period: "day",
    periodStart: "2026-11-11",
    missions: [
      {
        id: "push-ups-30",
        category: "gym",
        name: "30 push-ups",
        amount: 30,
        value: 18,
        coins: 10,
        completed: false,
        progress: "18 of 30 push-ups",
      },
      {
        id: "weight-logged",
        category: "weight",
        name: "Weight logged",
        amount: 1,
        value: 1,
        coins: 10,
        completed: true,
        progress: "Done",
      },
      {
        id: "outing",
        category: "social",
        name: "An outing",
        amount: 1,
        value: 0,
        coins: 10,
        completed: false,
        progress: "Not yet",
      },
    ],
    bonus: { coins: 25, earned: false },
  },
  week: {
    period: "week",
    periodStart: "2026-11-09",
    missions: [
      {
        id: "kilometres-at-goal",
        category: "running",
        name: "20 km run",
        amount: 20,
        value: 12.4,
        coins: 40,
        completed: false,
        progress: "12.4 of 20 km run",
      },
      {
        id: "pages-at-target",
        category: "learning",
        name: "100 pages read",
        amount: 100,
        value: 100,
        coins: 40,
        completed: true,
        progress: "Done",
      },
      {
        id: "nights-7-hours-5",
        category: "sleep",
        name: "5 nights of 7 hours",
        amount: 5,
        value: 2,
        coins: 40,
        completed: false,
        progress: "2 of 5 nights of 7 hours",
      },
    ],
    bonus: { coins: 100, earned: false },
  },
};

const TIER_REWARDS = {
  bronze: { xp: 50, coins: 10 },
  silver: { xp: 100, coins: 25 },
  gold: { xp: 200, coins: 50 },
  platinum: { xp: 400, coins: 100 },
  diamond: { xp: 800, coins: 250 },
} as const;

const FIVE_TIERS = ["bronze", "silver", "gold", "platinum", "diamond"] as const;

type Tier = keyof typeof TIER_REWARDS;
type TierState = AchievementsResponse["achievements"][number]["tiers"][number];

function tierState(
  tier: Tier,
  title: string,
  threshold: number,
  unlockedOn: string | null,
): TierState {
  return { tier, title, threshold, ...TIER_REWARDS[tier], unlockedOn };
}

function fiveTiers(
  name: string,
  unit: string,
  thresholds: readonly number[],
  unlockedOn: readonly string[],
): TierState[] {
  return FIVE_TIERS.map((tier, index) => {
    const threshold = thresholds[index] ?? 0;
    return tierState(
      tier,
      `${name}, ${threshold.toLocaleString("en-US")} ${unit}`,
      threshold,
      unlockedOn[index] ?? null,
    );
  });
}

export const ACHIEVEMENTS: AchievementsResponse = {
  achievements: [
    {
      id: "running-distance",
      family: "running-distance",
      category: "running",
      name: "Distance run",
      description: "Kilometres run in total.",
      tiers: fiveTiers(
        "Distance run",
        "km",
        [25, 100, 300, 1000, 2500],
        ["2026-05-02", "2026-10-12"],
      ),
      progress: { value: 138, target: 300, text: "138 of 300 km" },
    },
    {
      id: "first-marathon",
      family: "longest-run",
      category: "running",
      name: "First marathon",
      description: "A run of 42.2 km.",
      tiers: [tierState("diamond", "First marathon", 42.2, null)],
      progress: { value: 12, target: 42.2, text: "12 of 42.2 km" },
    },
    {
      id: "nights-7h",
      family: "nights",
      category: "sleep",
      name: "Nights of 7 h or more",
      description: "Nights with at least 7 hours of sleep.",
      tiers: fiveTiers(
        "Nights of 7 h or more",
        "nights",
        [7, 30, 100, 250, 500],
        ["2026-11-08"],
      ),
      progress: { value: 28, target: 30, text: "28 of 30 nights" },
    },
    {
      id: "under-100",
      family: "weigh-ins",
      category: "weight",
      name: "Under 100 kg",
      description: "A weigh-in under 100 kg.",
      tiers: [tierState("gold", "Under 100 kg", 1, "2026-09-20")],
      progress: { value: 1, target: null, text: "1 weigh-in" },
    },
    {
      id: "books-finished",
      family: "books-finished",
      category: "learning",
      name: "Books finished",
      description: "Books marked as finished.",
      tiers: fiveTiers("Books finished", "books", [1, 3, 8, 15, 30], []),
      progress: { value: 0, target: 1, text: "0 of 1 book" },
    },
  ],
  badges: { unlocked: 4, total: 17 },
  coins: { fromAchievements: 95 },
};

export const COINS: CoinsResponse = {
  balance: 130,
  entries: [
    {
      id: 6,
      date: "2026-11-11",
      amount: 25,
      kind: "mission-bonus",
      label: "All daily missions",
    },
    {
      id: 5,
      date: "2026-11-11",
      amount: 10,
      kind: "mission",
      label: "Weight logged",
    },
    {
      id: 4,
      date: "2026-11-08",
      amount: 10,
      kind: "achievement-tier",
      label: "Nights of 7 h or more, 7 nights",
    },
    {
      id: 3,
      date: "2026-10-12",
      amount: 25,
      kind: "achievement-tier",
      label: "Distance run, 100 km",
    },
    {
      id: 2,
      date: "2026-09-20",
      amount: 50,
      kind: "achievement-tier",
      label: "Under 100 kg",
    },
    {
      id: 1,
      date: "2026-05-02",
      amount: 10,
      kind: "achievement-tier",
      label: "Distance run, 25 km",
    },
  ],
};

export const NO_COINS: CoinsResponse = { balance: 0, entries: [] };

export const NO_GAINS: GainsResponse = { balance: 0, history: null, gains: [] };

export const BADGE_GAIN: GainsResponse["gains"][number] = {
  id: 7,
  kind: "achievement-tier",
  date: "2026-11-11",
  coins: 50,
  label: "Distance run, 300 km",
  badge: { category: "running", family: "running-distance", tier: "gold" },
  category: "running",
  period: null,
};

export const MISSION_GAIN: GainsResponse["gains"][number] = {
  id: 8,
  kind: "mission",
  date: "2026-11-11",
  coins: 10,
  label: "30 push-ups",
  badge: null,
  category: "gym",
  period: "day",
};

export const BONUS_GAIN: GainsResponse["gains"][number] = {
  id: 9,
  kind: "mission-bonus",
  date: "2026-11-11",
  coins: 25,
  label: "All daily missions",
  badge: null,
  category: null,
  period: "day",
};

export const HISTORY_GAINS: GainsResponse = {
  balance: 3960,
  history: { badges: 139, coins: 3960 },
  gains: [],
};
