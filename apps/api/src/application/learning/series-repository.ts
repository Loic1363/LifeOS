import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { Episode } from "../../domain/learning/episodes.js";
import type { LearningStatus } from "../../domain/learning/learning-values.js";
import type {
  Viewing,
  ViewingDetails,
} from "../../domain/learning/viewings.js";
import type { CatalogEpisode } from "./catalogs.js";
import type { CoverImage } from "./cover-image.js";

export interface SeriesDescription {
  readonly tvmazeId: number;
  readonly name: string;
  readonly premiered: CalendarDate | null;
  readonly ended: CalendarDate | null;
  readonly network: string | null;
  readonly tvmazeUrl: string | null;
}

export interface CatalogSnapshot extends SeriesDescription {
  readonly episodes: readonly CatalogEpisode[];
  readonly cover: CoverImage | null;
  readonly takenAt: Date;
}

export interface NewSeries extends CatalogSnapshot {
  readonly status: LearningStatus;
}

export interface SeriesRecord extends SeriesDescription {
  readonly id: number;
  readonly status: LearningStatus;
  readonly coverId: number | null;
  readonly refreshedAt: Date;
  readonly episodes: readonly Episode[];
  readonly viewings: readonly Viewing[];
}

export interface ViewingOfSeries {
  readonly seriesId: number;
  readonly viewing: Viewing;
}

export interface SeriesRepository {
  list(): Promise<readonly SeriesRecord[]>;
  find(id: number): Promise<SeriesRecord | null>;
  findByTvmazeId(tvmazeId: number): Promise<SeriesRecord | null>;
  addedTvmazeIds(): Promise<readonly number[]>;
  add(series: NewSeries): Promise<SeriesRecord>;
  setStatus(id: number, status: LearningStatus): Promise<boolean>;
  refresh(id: number, snapshot: CatalogSnapshot): Promise<boolean>;
  remove(id: number): Promise<boolean>;
  removeAll(): Promise<void>;
  findViewing(viewingId: number): Promise<ViewingOfSeries | null>;
  findViewingsBetween(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly Viewing[]>;
  addViewing(details: ViewingDetails): Promise<Viewing>;
  updateViewing(
    viewingId: number,
    details: ViewingDetails,
  ): Promise<Viewing | null>;
  removeViewing(viewingId: number): Promise<boolean>;
}

export const SERIES_REPOSITORY = Symbol("SeriesRepository");
