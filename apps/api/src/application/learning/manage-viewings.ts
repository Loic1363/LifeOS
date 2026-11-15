import {
  type LearningLanguage,
  type SubtitleChoice,
  statusOnceStarted,
} from "../../domain/learning/learning-values.js";
import { nextEpisode } from "../../domain/learning/series-progress.js";
import { languagesOfNextViewing } from "../../domain/learning/viewings.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import { invalidInput } from "../invalid-input-error.js";
import { logDayOf } from "./log-day.js";
import type { SeriesRecord, SeriesRepository } from "./series-repository.js";

export interface ViewingRequest {
  readonly day?: string | undefined;
  readonly audioLanguage?: LearningLanguage | undefined;
  readonly subtitles?: SubtitleChoice | undefined;
}

export interface ViewingCorrection {
  readonly episodeId: number;
  readonly day: string;
  readonly audioLanguage: LearningLanguage;
  readonly subtitles: SubtitleChoice;
}

export const NO_NEXT_EPISODE_MESSAGE =
  "there is no episode after the latest viewing";
export const FOREIGN_EPISODE_MESSAGE = "must be an episode of this series";

const EPISODE_PATH = ["episodeId"];
const DAY_PATH = ["day"];

function requireOwnEpisode(series: SeriesRecord, episodeId: number): number {
  if (!series.episodes.some((episode) => episode.id === episodeId)) {
    throw invalidInput(EPISODE_PATH, FOREIGN_EPISODE_MESSAGE);
  }
  return episodeId;
}

export class ManageViewings {
  constructor(
    private readonly series: SeriesRepository,
    private readonly clock: Clock,
  ) {}

  async addNext(
    seriesId: number,
    request: ViewingRequest,
  ): Promise<SeriesRecord | null> {
    const series = await this.series.find(seriesId);
    if (series === null) {
      return null;
    }
    const next = nextEpisode(series.episodes, series.viewings);
    if (next === null) {
      throw invalidInput(EPISODE_PATH, NO_NEXT_EPISODE_MESSAGE);
    }
    return this.record(series, next.id, request);
  }

  async add(
    seriesId: number,
    episodeId: number,
    request: ViewingRequest,
  ): Promise<SeriesRecord | null> {
    const series = await this.series.find(seriesId);
    if (series === null) {
      return null;
    }
    return this.record(series, requireOwnEpisode(series, episodeId), request);
  }

  async update(
    viewingId: number,
    correction: ViewingCorrection,
  ): Promise<SeriesRecord | null> {
    const found = await this.series.findViewing(viewingId);
    const series =
      found === null ? null : await this.series.find(found.seriesId);
    if (series === null) {
      return null;
    }
    await this.series.updateViewing(viewingId, {
      episodeId: requireOwnEpisode(series, correction.episodeId),
      day: requirePastOrPresentDate(correction.day, this.clock, DAY_PATH),
      audioLanguage: correction.audioLanguage,
      subtitles: correction.subtitles,
    });
    return this.series.find(series.id);
  }

  remove(viewingId: number): Promise<boolean> {
    return this.series.removeViewing(viewingId);
  }

  private async record(
    series: SeriesRecord,
    episodeId: number,
    request: ViewingRequest,
  ): Promise<SeriesRecord | null> {
    const usual = languagesOfNextViewing(series.viewings);
    await this.series.addViewing({
      episodeId,
      day: logDayOf(request.day, this.clock),
      audioLanguage: request.audioLanguage ?? usual.audioLanguage,
      subtitles: request.subtitles ?? usual.subtitles,
    });
    const started = statusOnceStarted(series.status);
    if (started !== series.status) {
      await this.series.setStatus(series.id, started);
    }
    return this.series.find(series.id);
  }
}
