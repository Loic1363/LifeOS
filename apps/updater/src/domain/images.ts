import { parseSemanticVersion } from "@lifeos/contracts";

export const LIFEOS_IMAGE_NAMES = ["api", "web", "tools", "updater"] as const;

export type LifeosImageName = (typeof LIFEOS_IMAGE_NAMES)[number];

const REGISTRY_PATTERN =
  /^[a-z0-9]+(?:[.-][a-z0-9]+)*(?::\d+)?(?:\/[a-z0-9]+(?:[._-][a-z0-9]+)*)*$/;
const PINNED_IMAGE_PATTERN =
  /^[a-z0-9]+(?:[._/-][a-z0-9]+)*(?::[A-Za-z0-9_][A-Za-z0-9_.-]{0,127})?@sha256:[0-9a-f]{64}$/;

export function isRegistry(text: string): boolean {
  return text.length <= 200 && REGISTRY_PATTERN.test(text);
}

export function lifeosImage(
  registry: string,
  name: LifeosImageName,
  version: string,
): string {
  return `${registry}/lifeos-${name}:${version}`;
}

export function isLifeosImageOf(
  image: string,
  registry: string,
  version: string,
): boolean {
  return LIFEOS_IMAGE_NAMES.some(
    (name) => image === lifeosImage(registry, name, version),
  );
}

export function isPinnedImage(image: string): boolean {
  return PINNED_IMAGE_PATTERN.test(image);
}

export function imageRefusal(
  image: string,
  registry: string,
  version: string,
): string | null {
  if (isLifeosImageOf(image, registry, version) || isPinnedImage(image)) {
    return null;
  }
  return `The image ${image} is neither a LifeOS image of version ${version} from ${registry} nor pinned by its digest.`;
}

export function isUpdaterImage(image: string, registry: string): boolean {
  const prefix = `${registry}/lifeos-updater:`;
  return (
    image.startsWith(prefix) &&
    parseSemanticVersion(image.slice(prefix.length)) !== null
  );
}

export function definitionContainerName(
  project: string,
  version: string,
): string {
  return `${project}-definition-${version}`;
}
