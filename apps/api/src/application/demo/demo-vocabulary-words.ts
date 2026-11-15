import type { PartOfSpeech } from "../../domain/learning/vocabulary.js";

export const DEMO_ENGLISH_BOOK = "Project Hail Mary";

export type DemoPlace =
  | { readonly season: number; readonly number: number }
  | { readonly page: number };

export interface DemoSightingSeed {
  readonly place: DemoPlace;
  readonly line?: string;
  readonly contextNote?: string;
}

export interface DemoSenseSeed {
  readonly partOfSpeech: PartOfSpeech;
  readonly definition?: string;
  readonly translation?: string;
  readonly example?: string;
  readonly ownNote?: string;
  readonly sightings: readonly DemoSightingSeed[];
}

export interface DemoWordSeed {
  readonly term: string;
  readonly phonetic?: string;
  readonly senses: readonly DemoSenseSeed[];
}

function episode(season: number, number: number): DemoPlace {
  return { season, number };
}

export const DEMO_WORDS: readonly DemoWordSeed[] = [
  {
    term: "awkward",
    phonetic: "/ˈɔk.wɚd/",
    senses: [
      {
        partOfSpeech: "adjective",
        definition: "Not easily managed; embarrassing.",
        translation: "gênant, embarrassant",
        example: "An awkward silence had fallen.",
        sightings: [
          { place: episode(1, 1), line: "Well, that was awkward." },
          {
            place: episode(2, 1),
            line: "This is so awkward.",
            contextNote: "Everyone watches the award being handed over",
          },
          { place: episode(3, 1), line: "A bit awkward, yes." },
        ],
      },
    ],
  },
  {
    term: "downsizing",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "A reduction in the number of employees of a company.",
        translation: "réduction d'effectifs",
        sightings: [
          {
            place: episode(1, 1),
            line: "There might be downsizing.",
            contextNote: "The rumour that runs through the whole pilot",
          },
        ],
      },
    ],
  },
  {
    term: "prank",
    phonetic: "/pɹæŋk/",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "A practical joke or mischievous trick.",
        translation: "farce, blague",
        sightings: [
          { place: episode(1, 1), line: "It's just a prank." },
          { place: episode(2, 3), line: "Best prank so far." },
        ],
      },
    ],
  },
  {
    term: "stapler",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "A device which binds together sheets of paper.",
        translation: "agrafeuse",
        sightings: [
          { place: episode(1, 1), line: "He put my stapler in jelly." },
        ],
      },
    ],
  },
  {
    term: "get along",
    senses: [
      {
        partOfSpeech: "verb",
        definition: "To interact or coexist well, without argument or trouble.",
        translation: "s'entendre",
        example: "I wish the kids would get along better.",
        sightings: [{ place: episode(1, 2), line: "We all get along here." }],
      },
    ],
  },
  {
    term: "deductible",
    senses: [
      {
        partOfSpeech: "noun",
        definition:
          "An amount of expenses that the insured must pay before the insurer pays.",
        translation: "franchise",
        ownNote: "Franchise d'assurance, pas un magasin",
        sightings: [
          {
            place: episode(1, 3),
            line: "The deductible went up again.",
            contextNote: "Choosing the cheapest health plan",
          },
        ],
      },
    ],
  },
  {
    term: "alliance",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "A union or connection of interests between parties.",
        translation: "alliance",
        sightings: [{ place: episode(1, 4), line: "We need an alliance." }],
      },
    ],
  },
  {
    term: "work out",
    phonetic: "/ˌwɝk ˈaʊt/",
    senses: [
      {
        partOfSpeech: "verb",
        definition: "To exercise, especially by lifting weights.",
        translation: "s'entraîner",
        example: "Wow, you're looking good! Do you work out?",
        sightings: [
          {
            place: episode(1, 5),
            line: "I work out every morning.",
            contextNote: "Before the basketball game in the warehouse",
          },
          { place: episode(2, 9), line: "I'm working out today." },
        ],
      },
      {
        partOfSpeech: "verb",
        translation: "bien se passer, marcher",
        ownNote: "Said of a plan or a relationship that turns out well",
        sightings: [
          { place: episode(2, 7), line: "It didn't work out between them." },
        ],
      },
    ],
  },
  {
    term: "hustle",
    senses: [
      {
        partOfSpeech: "verb",
        definition: "To rush or hurry; to play with energy.",
        translation: "se démener, se dépêcher",
        sightings: [{ place: episode(1, 5), line: "Come on, hustle!" }],
      },
    ],
  },
  {
    term: "purse",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "A handbag, especially a small one.",
        translation: "sac à main",
        sightings: [{ place: episode(1, 6), line: "She sells purses." }],
      },
    ],
  },
  {
    term: "bummer",
    phonetic: "/ˈbʌ.mɚ/",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "A disappointment, a pity, a shame.",
        translation: "déception, dommage",
        example: "That's a total bummer.",
        sightings: [
          { place: episode(2, 1), line: "That's a bummer." },
          { place: episode(3, 7), line: "Total bummer." },
        ],
      },
    ],
  },
  {
    term: "that's what she said",
    senses: [
      {
        partOfSpeech: "phrase",
        translation: "c'est ce qu'elle a dit",
        ownNote: "Michael's joke after any sentence that can be heard two ways",
        sightings: [
          { place: episode(2, 2), line: "That's what she said!" },
          { place: episode(2, 10), line: "That's what she said." },
          { place: episode(3, 5), contextNote: "Said by Jim this time" },
        ],
      },
    ],
  },
  {
    term: "harassment",
    senses: [
      {
        partOfSpeech: "noun",
        definition:
          "Persistent attacks and criticism causing worry and distress.",
        translation: "harcèlement",
        sightings: [{ place: episode(2, 2), line: "A seminar on harassment." }],
      },
    ],
  },
  {
    term: "fire",
    senses: [
      {
        partOfSpeech: "verb",
        definition: "To terminate the employment contract of an employee.",
        translation: "licencier, virer",
        ownNote: "Rien à voir avec le feu ici",
        sightings: [
          {
            place: episode(2, 5),
            line: "I have to fire someone today.",
            contextNote: "Halloween, the deadline is the end of the month",
          },
        ],
      },
    ],
  },
  {
    term: "nevertheless",
    phonetic: "/ˌnɛvɚðəˈlɛs/",
    senses: [
      {
        partOfSpeech: "adverb",
        definition: "In spite of what preceded; yet.",
        translation: "néanmoins, cependant",
        sightings: [{ place: episode(2, 6), line: "Nevertheless, I won." }],
      },
    ],
  },
  {
    term: "booze",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "Any alcoholic beverage.",
        translation: "alcool, gnôle",
        sightings: [
          {
            place: episode(2, 11),
            line: "A booze cruise in January.",
            contextNote: "The title of the episode",
          },
        ],
      },
    ],
  },
  {
    term: "grudge",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "Deep-seated and long-term animosity or ill will.",
        translation: "rancune",
        example: "He holds a grudge.",
        sightings: [{ place: episode(2, 12), line: "I don't hold grudges." }],
      },
    ],
  },
  {
    term: "hangover",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "Negative effects caused by previous drunkenness.",
        translation: "gueule de bois",
        sightings: [{ place: episode(2, 16), line: "Worst hangover ever." }],
      },
    ],
  },
  {
    term: "transfer",
    senses: [
      {
        partOfSpeech: "verb",
        definition: "To move or pass from one place or person to another.",
        translation: "muter, transférer",
        sightings: [
          { place: episode(3, 1), line: "He transferred to Stamford." },
        ],
      },
    ],
  },
  {
    term: "grief",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "Suffering, hardship; pain of mind arising from loss.",
        translation: "chagrin, deuil",
        sightings: [{ place: episode(3, 4), line: "Five stages of grief." }],
      },
    ],
  },
  {
    term: "branch",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "A location of an organization with several locations.",
        translation: "succursale, agence",
        sightings: [
          { place: episode(1, 1), line: "This branch is doing fine." },
          { place: episode(3, 7), line: "They're closing the branch." },
        ],
      },
    ],
  },
  {
    term: "merger",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "The legal union of two or more corporations into one.",
        translation: "fusion",
        sightings: [{ place: episode(3, 8), line: "After the merger." }],
      },
    ],
  },
  {
    term: "convict",
    senses: [
      {
        partOfSpeech: "noun",
        definition: "A person convicted of a crime by a judicial body.",
        translation: "détenu, condamné",
        sightings: [
          { place: episode(3, 9), line: "One of them is a convict." },
        ],
      },
    ],
  },
  {
    term: "squint",
    senses: [
      {
        partOfSpeech: "verb",
        definition: "To look with the eyes partly closed.",
        translation: "plisser les yeux",
        sightings: [{ place: { page: 12 }, line: "I squint at the light." }],
      },
    ],
  },
  {
    term: "numb",
    senses: [
      {
        partOfSpeech: "adjective",
        definition:
          "Physically unable to feel, not having the power of sensation.",
        translation: "engourdi",
        sightings: [{ place: { page: 48 }, line: "My legs are numb." }],
      },
    ],
  },
  {
    term: "figure out",
    senses: [
      {
        partOfSpeech: "verb",
        definition: "To come to understand; to discover or find a solution.",
        translation: "comprendre, trouver",
        sightings: [
          { place: { page: 104 }, line: "I have to figure this out." },
          { place: episode(3, 12), line: "We'll figure it out." },
        ],
      },
    ],
  },
];
