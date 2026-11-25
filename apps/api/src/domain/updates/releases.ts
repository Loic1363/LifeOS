import {
  compareVersionTexts,
  hasUpdater,
  parseSemanticVersion,
} from "./semantic-version.js";

export interface PublishedRelease {
  readonly version: string;
  readonly tag: string;
  readonly title: string;
  readonly publishedAt: Date;
  readonly notes: string;
  readonly prerelease: boolean;
  readonly sourceUrl: string;
}

export type ReleaseRelation = "newer" | "installed" | "older";
export type ReleaseRefusal = "installed" | "no-updater";

export interface ListedRelease extends PublishedRelease {
  readonly relation: ReleaseRelation;
  readonly refusal: ReleaseRefusal | null;
}

export function versionOfTag(tag: string): string | null {
  const version = tag.startsWith("v") ? tag.slice(1) : tag;
  return parseSemanticVersion(version) === null ? null : version;
}

export function newestFirst(
  releases: readonly PublishedRelease[],
): PublishedRelease[] {
  return [...releases].sort((left, right) =>
    compareVersionTexts(right.version, left.version),
  );
}

function relationOf(version: string, installed: string): ReleaseRelation {
  const difference = compareVersionTexts(version, installed);
  return difference > 0 ? "newer" : difference < 0 ? "older" : "installed";
}

export function listedReleases(
  releases: readonly PublishedRelease[],
  installed: string,
): ListedRelease[] {
  return newestFirst(releases).map((release) => {
    const relation = relationOf(release.version, installed);
    return {
      ...release,
      relation,
      refusal:
        relation === "installed"
          ? "installed"
          : hasUpdater(release.version)
            ? null
            : "no-updater",
    };
  });
}

export function newestFullReleaseAbove(
  releases: readonly PublishedRelease[],
  installed: string,
  excluded: ReadonlySet<string>,
): PublishedRelease | null {
  return (
    newestFirst(releases).find(
      (release) =>
        !release.prerelease &&
        !excluded.has(release.version) &&
        hasUpdater(release.version) &&
        compareVersionTexts(release.version, installed) > 0,
    ) ?? null
  );
}
