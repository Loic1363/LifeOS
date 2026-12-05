import {
  type VocabularyFilter,
  type VocabularySort,
  selectWords,
} from "../../domain/learning/vocabulary-list.js";
import {
  type VocabularyFilterOptions,
  filterOptionsOf,
} from "../../domain/learning/vocabulary-places.js";
import {
  displayTerm,
  normalizeTerm,
} from "../../domain/learning/vocabulary-term.js";
import {
  type SenseDetails,
  type SenseTexts,
  type Word,
  isLastSense,
  sourceAfterEdit,
  textOrNull,
  validateSense,
  validateSightingEdit,
} from "../../domain/learning/vocabulary.js";
import type { Clock } from "../clock.js";
import { InvalidInputError, invalidInput } from "../invalid-input-error.js";
import type { PronunciationSource } from "./dictionary.js";
import { logDayOf } from "./log-day.js";
import type {
  NewSighting,
  PlaceReference,
  VocabularyRepository,
  WordAudio,
} from "./vocabulary-repository.js";

export interface SightingRequest {
  readonly place: PlaceReference;
  readonly day?: string | undefined;
  readonly line: string | null;
  readonly contextNote: string | null;
}

export interface SightingEditRequest {
  readonly day: string;
  readonly line: string | null;
  readonly contextNote: string | null;
  readonly page: number | null;
}

export interface NewWordRequest {
  readonly term: string;
  readonly phonetic: string | null;
  readonly pronunciationSource: string | null;
  readonly sourceUrl: string | null;
  readonly sense: SenseDetails;
  readonly sighting: SightingRequest;
}

export type WordAddition =
  | { readonly outcome: "added"; readonly word: Word }
  | { readonly outcome: "already_added"; readonly word: Word };

export interface VocabularyList {
  readonly words: readonly Word[];
  readonly wordCount: number;
  readonly filters: VocabularyFilterOptions;
}

export const UNKNOWN_PLACE_MESSAGE =
  "must be an episode, a book or a video of the library";

const SENSE_PATH = ["sense"];
const EDITED_SENSE_PATH: readonly string[] = [];
const PLACE_PATH = ["sighting", "place"];
const DEFAULT_SORT: VocabularySort = "recent";

export class ManageVocabulary {
  constructor(
    private readonly vocabulary: VocabularyRepository,
    private readonly pronunciations: PronunciationSource,
    private readonly clock: Clock,
  ) {}

  async list(
    filter: VocabularyFilter,
    sort: VocabularySort = DEFAULT_SORT,
  ): Promise<VocabularyList> {
    const words = await this.vocabulary.list();
    return {
      words: selectWords(words, filter, sort),
      wordCount: words.length,
      filters: filterOptionsOf(words),
    };
  }

  everyWord(): Promise<readonly Word[]> {
    return this.vocabulary.list();
  }

  find(wordId: number): Promise<Word | null> {
    return this.vocabulary.find(wordId);
  }

  match(term: string): Promise<Word | null> {
    return this.vocabulary.findByNormalizedTerm(normalizeTerm(term));
  }

  metInSeries(seriesId: number): Promise<readonly Word[]> {
    return this.vocabulary.list({ seriesId });
  }

  metInBook(bookId: number): Promise<readonly Word[]> {
    return this.vocabulary.list({ bookId });
  }

  metInVideo(videoId: number): Promise<readonly Word[]> {
    return this.vocabulary.list({ videoId });
  }

  audio(audioId: number): Promise<WordAudio | null> {
    return this.vocabulary.findAudio(audioId);
  }

  async add(request: NewWordRequest): Promise<WordAddition> {
    const existing = await this.match(request.term);
    if (existing !== null) {
      return { outcome: "already_added", word: existing };
    }
    const sense = this.validSense(request.sense);
    const sighting = await this.sightingOf(request.sighting);
    const word = await this.vocabulary.add({
      term: displayTerm(request.term),
      normalizedTerm: normalizeTerm(request.term),
      phonetic: textOrNull(request.phonetic),
      sourceUrl: textOrNull(request.sourceUrl),
      audio:
        request.pronunciationSource === null
          ? null
          : await this.pronunciations.audio(request.pronunciationSource),
      sense,
      sighting,
    });
    return { outcome: "added", word };
  }

  async addSense(
    wordId: number,
    sense: SenseDetails,
    sighting: SightingRequest,
  ): Promise<Word | null> {
    if ((await this.vocabulary.find(wordId)) === null) {
      return null;
    }
    await this.vocabulary.addSense(
      wordId,
      this.validSense(sense),
      await this.sightingOf(sighting),
    );
    return this.vocabulary.find(wordId);
  }

  async addSighting(
    senseId: number,
    sighting: SightingRequest,
  ): Promise<Word | null> {
    const found = await this.vocabulary.findSense(senseId);
    if (found === null) {
      return null;
    }
    await this.vocabulary.addSighting(senseId, await this.sightingOf(sighting));
    return this.vocabulary.find(found.wordId);
  }

  async updateSense(senseId: number, texts: SenseTexts): Promise<Word | null> {
    const found = await this.vocabulary.findSense(senseId);
    if (found === null) {
      return null;
    }
    await this.vocabulary.updateSense(
      senseId,
      this.validSense(
        { ...texts, source: sourceAfterEdit(found.sense, texts) },
        EDITED_SENSE_PATH,
      ),
    );
    return this.vocabulary.find(found.wordId);
  }

  async updateSighting(
    sightingId: number,
    request: SightingEditRequest,
  ): Promise<Word | null> {
    const found = await this.vocabulary.findSighting(sightingId);
    if (found === null) {
      return null;
    }
    const edit = validateSightingEdit(found.sighting.place, {
      day: logDayOf(request.day, this.clock),
      line: request.line,
      contextNote: request.contextNote,
      page: request.page,
    });
    if (!edit.ok) {
      throw new InvalidInputError(edit.issues);
    }
    await this.vocabulary.updateSighting(sightingId, edit.value);
    return this.vocabulary.find(found.wordId);
  }

  removeSighting(sightingId: number): Promise<boolean> {
    return this.vocabulary.removeSighting(sightingId);
  }

  async removeSense(senseId: number): Promise<boolean> {
    const found = await this.vocabulary.findSense(senseId);
    if (found === null) {
      return false;
    }
    const word = await this.vocabulary.find(found.wordId);
    return word !== null && isLastSense(word, senseId)
      ? this.vocabulary.remove(word.id)
      : this.vocabulary.removeSense(senseId);
  }

  remove(wordId: number): Promise<boolean> {
    return this.vocabulary.remove(wordId);
  }

  private validSense(
    sense: SenseDetails,
    path: readonly string[] = SENSE_PATH,
  ): SenseDetails {
    const validated = validateSense(sense, path);
    if (!validated.ok) {
      throw new InvalidInputError(validated.issues);
    }
    return validated.value;
  }

  private async sightingOf(request: SightingRequest): Promise<NewSighting> {
    const day = logDayOf(request.day, this.clock);
    if ((await this.vocabulary.resolvePlace(request.place)) === null) {
      throw invalidInput(PLACE_PATH, UNKNOWN_PLACE_MESSAGE);
    }
    return {
      place: request.place,
      day,
      line: textOrNull(request.line),
      contextNote: textOrNull(request.contextNote),
    };
  }
}
