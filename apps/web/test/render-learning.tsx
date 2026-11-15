import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { createDataClient, DataProvider } from "../src/data";
import {
  LearningPage,
  type LearningLocation,
} from "../src/features/learning/LearningPage";
import type { VocabularyTarget } from "../src/features/learning/vocabulary-target";
import type { FakeApi } from "./fake-api";
import { THE_OFFICE } from "./fake-learning-api";

export const SEARCH_WAIT = { timeout: 3000 };

export interface RenderedLearning {
  readonly location: () => LearningLocation;
  readonly openedVocabulary: () => VocabularyTarget | null;
}

interface HarnessProps {
  start: LearningLocation;
  onLocation: (location: LearningLocation) => void;
  onVocabulary: (target: VocabularyTarget) => void;
}

function Harness({
  start,
  onLocation,
  onVocabulary,
}: HarnessProps): ReactElement {
  const [current, setCurrent] = useState(start);
  return (
    <LearningPage
      location={current}
      onNavigate={(location) => {
        onLocation(location);
        setCurrent(location);
      }}
      onOpenVocabulary={onVocabulary}
    />
  );
}

export function renderLearning(
  start: LearningLocation = { view: "series", panel: null },
): RenderedLearning {
  let latest = start;
  let vocabulary: VocabularyTarget | null = null;
  render(
    <DataProvider client={createDataClient({ retries: 0 })}>
      <Harness
        start={start}
        onLocation={(location) => {
          latest = location;
        }}
        onVocabulary={(target) => {
          vocabulary = target;
        }}
      />
    </DataProvider>,
  );
  return { location: () => latest, openedVocabulary: () => vocabulary };
}

export function type(field: HTMLElement, text: string): void {
  fireEvent.focus(field);
  fireEvent.change(field, { target: { value: text } });
}

export function group(name: string): HTMLElement {
  return screen.getByRole("region", { name });
}

export function findGroup(name: string): Promise<HTMLElement> {
  return screen.findByRole("region", { name });
}

export function groupNames(): readonly (string | null)[] {
  return screen
    .getAllByRole("region")
    .map((region) => region.getAttribute("aria-label"));
}

export function titles(region: HTMLElement): readonly (string | null)[] {
  return within(region)
    .getAllByRole("article")
    .map((tile) => within(tile).getByRole("heading").textContent);
}

export function findPanel(name: string): Promise<HTMLElement> {
  return screen.findByRole("dialog", { name });
}

export function watchedTheOffice(api: FakeApi): number {
  const id = api.learning.addSeries(THE_OFFICE);
  api.learning.watch(id, 1, 1, "2026-11-10");
  api.learning.watch(id, 1, 2, "2026-11-11", {
    audioLanguage: "english",
    subtitles: "french",
  });
  return id;
}

export const CURRENT_BOOK = "La plus secrète mémoire des hommes";

export function readingBook(api: FakeApi): number {
  return api.learning.addBook(
    {
      title: CURRENT_BOOK,
      authors: ["Mohamed Mbougar Sarr"],
      language: "french",
      pageCount: 448,
    },
    { "2026-11-08": 112, "2026-11-12": 142 },
  );
}
