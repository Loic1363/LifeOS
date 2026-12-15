import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const configuration = readFileSync(
  new URL("../../../../../infra/images/nginx.conf", import.meta.url),
  "utf8",
);

function locationBlock(path: string): string {
  const opening = `location ${path} {`;
  const start = configuration.indexOf(opening);
  return start < 0
    ? ""
    : configuration.slice(start, configuration.indexOf("}", start));
}

describe("the production proxy", () => {
  it("logs no address of the road map, neither its requests nor its errors", () => {
    const map = locationBlock("/api/road/map");

    expect(map).toContain("access_log off;");
    expect(map).toContain("error_log /dev/null;");
    expect(map).toContain("proxy_pass http://lifeos_api;");
  });

  it("never redirects the road map, as a rule ending with a slash would", () => {
    expect(locationBlock("/api/road/map/")).toBe("");
  });
});
