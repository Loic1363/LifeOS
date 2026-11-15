import type { LearningStatus } from "../../domain/learning/learning-values.js";
import type { Clock } from "../clock.js";
import {
  type CatalogSeriesResult,
  CatalogUnavailableError,
  type SeriesCatalog,
} from "./catalogs.js";
import type { CoverImage } from "./cover-image.js";
import type {
  CatalogSnapshot,
  SeriesRecord,
  SeriesRepository,
} from "./series-repository.js";

export interface SeriesSearchResult extends CatalogSeriesResult {
  readonly added: boolean;
}

export type SeriesAddition =
  | { readonly outcome: "added"; readonly series: SeriesRecord }
  | { readonly outcome: "already_added" }
  | { readonly outcome: "unknown" };

export class ManageSeries {
  constructor(
    private readonly series: SeriesRepository,
    private readonly catalog: SeriesCatalog,
    private readonly clock: Clock,
  ) {}

  async search(text: string): Promise<readonly SeriesSearchResult[]> {
    const results = await this.catalog.search(text);
    const added = new Set(await this.series.addedTvmazeIds());
    return results.map((result) => ({
      ...result,
      added: added.has(result.tvmazeId),
    }));
  }

  list(): Promise<readonly SeriesRecord[]> {
    return this.series.list();
  }

  find(id: number): Promise<SeriesRecord | null> {
    return this.series.find(id);
  }

  async add(tvmazeId: number): Promise<SeriesAddition> {
    if ((await this.series.findByTvmazeId(tvmazeId)) !== null) {
      return { outcome: "already_added" };
    }
    const snapshot = await this.snapshotOf(tvmazeId);
    if (snapshot === null) {
      return { outcome: "unknown" };
    }
    return {
      outcome: "added",
      series: await this.series.add({ ...snapshot, status: "want" }),
    };
  }

  async setStatus(
    id: number,
    status: LearningStatus,
  ): Promise<SeriesRecord | null> {
    return (await this.series.setStatus(id, status))
      ? this.series.find(id)
      : null;
  }

  async refresh(id: number): Promise<SeriesRecord | null> {
    const stored = await this.series.find(id);
    if (stored === null) {
      return null;
    }
    const snapshot = await this.snapshotOf(stored.tvmazeId);
    if (snapshot === null) {
      throw new CatalogUnavailableError(
        "tvmaze",
        "unexpected_response",
        `TVmaze no longer lists the show ${String(stored.tvmazeId)}`,
      );
    }
    await this.series.refresh(id, snapshot);
    return this.series.find(id);
  }

  remove(id: number): Promise<boolean> {
    return this.series.remove(id);
  }

  private async posterOf(
    imageUrls: readonly string[],
  ): Promise<CoverImage | null> {
    for (const imageUrl of imageUrls) {
      const poster = await this.catalog.image(imageUrl);
      if (poster !== null) {
        return poster;
      }
    }
    return null;
  }

  private async snapshotOf(tvmazeId: number): Promise<CatalogSnapshot | null> {
    const show = await this.catalog.load(tvmazeId);
    if (show === null) {
      return null;
    }
    return {
      tvmazeId: show.tvmazeId,
      name: show.name,
      premiered: show.premiered,
      ended: show.ended,
      network: show.network,
      tvmazeUrl: show.tvmazeUrl,
      episodes: show.episodes,
      cover: await this.posterOf(show.imageUrls),
      takenAt: this.clock.now(),
    };
  }
}
