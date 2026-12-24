import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { setViewportWidth, WIDE_VIEWPORT_WIDTH } from "./viewport";

beforeEach(() => {
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as HTMLCanvasElement["getContext"];
  Element.prototype.scrollIntoView = () => undefined;
  Element.prototype.scrollBy = () => undefined;
});

afterEach(() => {
  cleanup();
});
