import { readFileSync } from "node:fs";
import { join } from "node:path";
import { releasedSection } from "./changelog.ts";
import { CHANGELOG_FILE } from "./git-commands.ts";
import { REPOSITORY_ROOT } from "./release.ts";

const DATE_FLAG = "--date";

const [version = "", flag] = process.argv.slice(2);
const section = releasedSection(
  readFileSync(join(REPOSITORY_ROOT, CHANGELOG_FILE), "utf8"),
  version.replace(/^v/, ""),
);
if (section === null) {
  console.error(`${CHANGELOG_FILE} has no section for ${version}`);
  process.exitCode = 1;
} else {
  console.log(flag === DATE_FLAG ? section.date : section.body);
}
