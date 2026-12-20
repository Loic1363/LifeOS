import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { areaNames } from "../../style";
import { StylePreview } from "./StylePreview";
import { dotPath, ROUTE_END } from "./style-preview-shapes";

const STYLE_IDS = ["atlas", "classic", "source", "studio"] as const;

function previewOf(styleId: string): HTMLElement {
  const { container } = render(<StylePreview styleId={styleId} />);
  const preview = container.querySelector<HTMLElement>(
    `[data-style-preview="${styleId}"]`,
  );
  if (preview === null) {
    throw new Error(`No preview for ${styleId}`);
  }
  return preview;
}

function partOf(preview: HTMLElement, part: string): HTMLElement {
  const element = preview.querySelector<HTMLElement>(`[data-part="${part}"]`);
  if (element === null) {
    throw new Error(`No ${part} in the preview`);
  }
  return element;
}

function railOf(preview: HTMLElement): HTMLElement {
  const rail = preview.firstElementChild;
  if (!(rail instanceof HTMLElement)) {
    throw new Error("The preview has no rail");
  }
  return rail;
}

function areasIn(element: Element): (string | null)[] {
  return [...element.querySelectorAll("[data-area]")].map((marker) =>
    marker.getAttribute("data-area"),
  );
}

function numbersIn(path: string | null | undefined): number[] {
  return (path?.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

describe("the Studio thumbnail", () => {
  it("draws a title and columns with one in coral, straight in the page beside the sidebar", () => {
    const preview = previewOf("studio");
    const page = partOf(preview, "window");
    const columns = partOf(preview, "columns");

    expect(page.parentElement).toBe(preview.lastElementChild);
    expect(page.children).toHaveLength(2);
    expect(page.lastElementChild).toBe(columns);
    expect(preview.querySelector('[data-part="source-list"]')).toBeNull();
    expect(columns.children).toHaveLength(6);
    expect(columns.querySelectorAll('[data-highlighted="true"]')).toHaveLength(
      1,
    );
  });
});

describe("the Atlas thumbnail", () => {
  it("draws one pointy-top hexagon outline, and no triangle", () => {
    const preview = previewOf("atlas");
    const polygons = [...preview.querySelectorAll("polygon")];

    expect(polygons).toHaveLength(1);
    const corners = (polygons[0]?.getAttribute("points") ?? "").split(" ");
    expect(corners).toHaveLength(6);
    expect(corners[0]).toBe("10,1");
    expect(
      preview
        .querySelector('[data-shape="hexagon"]')
        ?.contains(polygons[0] ?? null),
    ).toBe(true);
    expect(preview.querySelector('[data-shape="reading"]')).toBeNull();
  });

  it("shows a muted LVL label above the level 8", () => {
    const level = partOf(previewOf("atlas"), "level");

    expect(level.textContent).toContain("LVL8");
  });

  it("has a meter of ten segments, the first six light and the last four dim", () => {
    const meter = partOf(previewOf("atlas"), "meter");

    expect(
      [...meter.children].map((segment) => segment.getAttribute("data-filled")),
    ).toEqual([
      ...Array<string>(6).fill("true"),
      ...Array<string>(4).fill("false"),
    ]);
  });

  it("shows three coloured rows and a map tile with one route ending in a dot", () => {
    const records = partOf(previewOf("atlas"), "records");
    const map = partOf(records, "map");

    expect(areasIn(records)).toEqual(["body", "sleep", "gym"]);
    expect(map.querySelectorAll('[data-shape="route"]')).toHaveLength(1);
    expect(
      map.querySelector('[data-shape="route-end"]')?.getAttribute("d"),
    ).toBe(dotPath(ROUTE_END));
    expect(
      numbersIn(
        map.querySelector('[data-shape="route"]')?.getAttribute("d"),
      ).slice(-2),
    ).toEqual([ROUTE_END.x, ROUTE_END.y]);
  });

  it("holds nothing else: no score, no chart, no rings, no layers", () => {
    const preview = previewOf("atlas");
    const page = preview.lastElementChild;

    expect(page?.textContent).toBe("LVL8");
    expect(
      [...preview.querySelectorAll("[data-part]")].map((part) =>
        part.getAttribute("data-part"),
      ),
    ).toEqual(["level", "meter", "records", "map"]);
    expect(preview.querySelectorAll("[data-emphasized]")).toHaveLength(0);
    expect(preview.querySelectorAll("[style]")).toHaveLength(0);
  });
});

describe("the Classic and Source thumbnails", () => {
  it("keep Classic: the score, one square per area and six columns", () => {
    const preview = previewOf("classic");
    const page = preview.lastElementChild;

    expect(page?.textContent).toBe("838");
    expect(page ? areasIn(page) : []).toEqual([...areaNames]);
    expect(preview.querySelectorAll("[data-emphasized]")).toHaveLength(6);
    expect(preview.querySelectorAll("svg")).toHaveLength(0);
  });

  it("keep Source: the score, three rings and three layers", () => {
    const preview = previewOf("source");

    expect(preview.lastElementChild?.textContent).toBe("838");
    expect(preview.querySelectorAll("[style]")).toHaveLength(3);
    expect(areasIn(preview).slice(5)).toEqual([
      "body",
      "social",
      "learning",
      "learning",
      "social",
      "body",
    ]);
    expect(preview.querySelectorAll("svg")).toHaveLength(0);
  });
});

function declaredOn(element: Element): Map<string, string> {
  const declarations = new Map<string, string>();
  for (const sheet of document.styleSheets) {
    for (const rule of sheet.cssRules) {
      if (rule instanceof CSSStyleRule && element.matches(rule.selectorText)) {
        for (const declaration of rule.style.cssText.split(";")) {
          const [property = "", ...value] = declaration.split(":");
          if (property.trim() !== "") {
            declarations.set(property.trim(), value.join(":").trim());
          }
        }
      }
    }
  }
  return declarations;
}

function horizontalProperties(declarations: Map<string, string>): string[] {
  return [...declarations.keys()].filter((property) =>
    /^(border|margin|padding)(-(left|right|inline.*))?$/.test(property),
  );
}

function oneSidedProperties(declarations: Map<string, string>): string[] {
  return [...declarations.keys()].filter((property) =>
    /^(margin|inset|left|right)$|-(left|right|inline-start|inline-end)$/.test(
      property,
    ),
  );
}

describe.each(STYLE_IDS)("the rail of the %s thumbnail", (styleId) => {
  it("holds the first five area squares, centred across its full width", () => {
    const rail = railOf(previewOf(styleId));
    const declarations = declaredOn(rail);

    expect(areasIn(rail)).toEqual(areaNames.slice(0, 5));
    expect(declarations.get("align-items")).toBe("center");
    expect(horizontalProperties(declarations)).toEqual(["padding"]);
    expect(declarations.get("padding")?.split(" ")[1]).toBe("0");
    for (const square of rail.children) {
      expect(oneSidedProperties(declaredOn(square))).toEqual([]);
    }
  });

  it("leaves the divider to the page beside it", () => {
    const page = previewOf(styleId).lastElementChild;
    if (page === null) {
      throw new Error("The preview has no page");
    }

    expect(declaredOn(page).get("border-left")).toBe(
      "var(--border-hairline) solid var(--color-hairline)",
    );
  });
});
