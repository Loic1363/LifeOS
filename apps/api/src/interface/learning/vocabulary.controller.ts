import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
  StreamableFile,
} from "@nestjs/common";
import type {
  NewSenseInput,
  NewWordInput,
  RecordIdPath,
  SenseUpdateInput,
  SightingInput,
  SightingUpdateInput,
  VocabularyLookupQuery,
  VocabularyLookupResponse,
  WordDetail,
  WordListQuery,
  WordListResponse,
  WordMatchQuery,
  WordMatchResponse,
} from "@lifeos/contracts";
import { LookUpWord } from "../../application/learning/look-up-word.js";
import { ManageVocabulary } from "../../application/learning/manage-vocabulary.js";
import type { VocabularyFilter } from "../../domain/learning/vocabulary-list.js";
import {
  newSenseInputPipe,
  newWordInputPipe,
  recordIdPathPipe,
  senseUpdateInputPipe,
  sightingInputPipe,
  sightingUpdateInputPipe,
  vocabularyLookupQueryPipe,
  wordListQueryPipe,
  wordMatchQueryPipe,
} from "../validation/contract-pipes.js";
import { found, removed } from "./found.js";
import {
  toLookupResponse,
  toWordDetail,
  toWordListResponse,
  toWordMatchResponse,
} from "./vocabulary-response.js";

export const WORD_ALREADY_ADDED_MESSAGE =
  "This word is already in your vocabulary";
export const PRONUNCIATION_CACHE_CONTROL =
  "public, max-age=31536000, immutable";

function optionalNumber(text: string | undefined): number | undefined {
  return text === undefined ? undefined : Number(text);
}

function filterOf(query: WordListQuery): VocabularyFilter {
  return {
    text: query.q,
    seriesId: optionalNumber(query.seriesId),
    season: optionalNumber(query.season),
    episodeId: optionalNumber(query.episodeId),
    bookId: optionalNumber(query.bookId),
    videoId: optionalNumber(query.videoId),
  };
}

@Controller("learning")
export class VocabularyController {
  constructor(
    @Inject(LookUpWord) private readonly lookUpWord: LookUpWord,
    @Inject(ManageVocabulary) private readonly vocabulary: ManageVocabulary,
  ) {}

  @Get("vocabulary/lookup")
  async lookup(
    @Query(vocabularyLookupQueryPipe) query: VocabularyLookupQuery,
  ): Promise<VocabularyLookupResponse> {
    return toLookupResponse(await this.lookUpWord.execute(query.term));
  }

  @Get("vocabulary/words/match")
  async match(
    @Query(wordMatchQueryPipe) query: WordMatchQuery,
  ): Promise<WordMatchResponse> {
    return toWordMatchResponse(await this.vocabulary.match(query.term));
  }

  @Get("vocabulary/words")
  async list(
    @Query(wordListQueryPipe) query: WordListQuery,
  ): Promise<WordListResponse> {
    return toWordListResponse(
      await this.vocabulary.list(filterOf(query), query.sort),
    );
  }

  @Post("vocabulary/words")
  async add(@Body(newWordInputPipe) input: NewWordInput): Promise<WordDetail> {
    const addition = await this.vocabulary.add(input);
    if (addition.outcome === "already_added") {
      throw new ConflictException(WORD_ALREADY_ADDED_MESSAGE);
    }
    return toWordDetail(addition.word);
  }

  @Get("vocabulary/words/:id")
  async get(@Param(recordIdPathPipe) path: RecordIdPath): Promise<WordDetail> {
    return toWordDetail(found(await this.vocabulary.find(Number(path.id))));
  }

  @Delete("vocabulary/words/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param(recordIdPathPipe) path: RecordIdPath): Promise<void> {
    removed(await this.vocabulary.remove(Number(path.id)));
  }

  @Post("vocabulary/words/:id/senses")
  async addSense(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(newSenseInputPipe) input: NewSenseInput,
  ): Promise<WordDetail> {
    return toWordDetail(
      found(
        await this.vocabulary.addSense(
          Number(path.id),
          input.sense,
          input.sighting,
        ),
      ),
    );
  }

  @Put("vocabulary/senses/:id")
  async updateSense(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(senseUpdateInputPipe) input: SenseUpdateInput,
  ): Promise<WordDetail> {
    return toWordDetail(
      found(await this.vocabulary.updateSense(Number(path.id), input)),
    );
  }

  @Delete("vocabulary/senses/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeSense(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<void> {
    removed(await this.vocabulary.removeSense(Number(path.id)));
  }

  @Post("vocabulary/senses/:id/sightings")
  async addSighting(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(sightingInputPipe) input: SightingInput,
  ): Promise<WordDetail> {
    return toWordDetail(
      found(await this.vocabulary.addSighting(Number(path.id), input)),
    );
  }

  @Put("vocabulary/sightings/:id")
  async updateSighting(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(sightingUpdateInputPipe) input: SightingUpdateInput,
  ): Promise<WordDetail> {
    return toWordDetail(
      found(await this.vocabulary.updateSighting(Number(path.id), input)),
    );
  }

  @Delete("vocabulary/sightings/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeSighting(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<void> {
    removed(await this.vocabulary.removeSighting(Number(path.id)));
  }

  @Get("pronunciations/:id")
  @Header("Cache-Control", PRONUNCIATION_CACHE_CONTROL)
  async pronunciation(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<StreamableFile> {
    const audio = found(await this.vocabulary.audio(Number(path.id)));
    return new StreamableFile(audio.content, {
      type: audio.mediaType,
      length: audio.content.length,
    });
  }
}
