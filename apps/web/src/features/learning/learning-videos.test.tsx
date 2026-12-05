import type { VideoPreview } from "@lifeos/contracts";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import {
  SEARCH_WAIT,
  findPanel,
  renderLearning,
  type,
  watchedTheOffice,
} from "../../../test/render-learning";
import { ENGLISH_WEEK_TITLE } from "./EnglishWeekBand";
import {
  LINK_REFUSALS,
  LOOKING_UP,
  NO_VIDEO,
  NO_WORD_IN_VIDEO,
  OPEN_ON_YOUTUBE,
  PREVIEW_FAILED,
  UNKNOWN_VIDEO,
  VIDEO_LINK_FIELD,
} from "./video-view";

const TODAY = "2026-12-04";
const YOUTUBE_ID = "aB3_dE-9xYz";
const WATCH_LINK = `https://www.youtube.com/watch?v=${YOUTUBE_ID}`;
const THUMBNAIL = `https://i.ytimg.com/vi/${YOUTUBE_ID}/mqdefault.jpg`;

const FROM_DATA_API: VideoPreview = {
  outcome: "preview",
  youtubeId: YOUTUBE_ID,
  title: "Why harbours silt up",
  channel: "Tidewater Notes",
  channelId: "UCtidewaternotes000000001",
  durationSeconds: 754,
  thumbnailUrl: THUMBNAIL,
  source: "youtube_data",
  gap: null,
  alreadyWatchedOn: null,
};

const FROM_OEMBED: VideoPreview = {
  ...FROM_DATA_API,
  channelId: null,
  durationSeconds: null,
  source: "oembed",
  gap: "no_key",
};

const FROM_NOWHERE: VideoPreview = {
  ...FROM_OEMBED,
  title: null,
  channel: null,
  source: "none",
  gap: "youtube_unreachable",
};

let api: FakeApi;

function linkField(): HTMLElement {
  return screen.getByRole("textbox", { name: VIDEO_LINK_FIELD });
}

function paste(link: string): void {
  type(linkField(), link);
}

function findPreview(): Promise<HTMLElement> {
  return screen.findByRole("region", { name: "Video to add" }, SEARCH_WAIT);
}

function addButton(preview: HTMLElement): HTMLElement {
  return within(preview).getByRole("button", { name: "Add" });
}

function videoList(): Promise<HTMLElement> {
  return screen.findByRole("list", { name: "Videos, most recent first" });
}

function rowTitles(list: HTMLElement): readonly (string | null)[] {
  return within(list)
    .getAllByRole("listitem")
    .map((row) => within(row).getByRole("button").textContent);
}

function lastPostedVideo(): unknown {
  return api.requests
    .filter(
      (request) =>
        request.method === "POST" && request.path === "/api/learning/videos",
    )
    .at(-1)?.body;
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Videos view", () => {
  it("offers the paste field and says how to add the first video", async () => {
    renderLearning({ view: "videos", panel: null });

    expect(await screen.findByText(NO_VIDEO)).toBeInTheDocument();
    expect(linkField()).toHaveValue("");
    expect(
      screen.queryByRole("region", { name: "Videos" }),
    ).not.toBeInTheDocument();
  });

  it("lists the videos from the most recent, with thumbnail, title, channel, duration, day and words", async () => {
    api.learning.addVideo({ title: "An older video", day: "2026-11-20" });
    const latest = api.learning.addVideo({
      title: "Why harbours silt up",
      youtubeId: YOUTUBE_ID,
      durationSeconds: 754,
      day: "2026-12-03",
    });
    api.learning.addVideo({
      title: "A clinker dinghy",
      channel: "Saltmarsh Workshop",
      durationSeconds: 3765,
      day: "2026-12-01",
    });
    api.learning.vocabulary.addWord({
      term: "silt",
      senses: [
        {
          translation: "limon",
          sightings: [
            { place: { kind: "video", videoId: latest }, day: "2026-12-03" },
          ],
        },
      ],
    });
    renderLearning({ view: "videos", panel: null });

    const list = await videoList();

    expect(rowTitles(list)).toEqual([
      "Why harbours silt up",
      "A clinker dinghy",
      "An older video",
    ]);
    const [first, second] = within(list).getAllByRole("listitem");
    if (first === undefined || second === undefined) {
      throw new Error("The list holds fewer than two videos");
    }
    expect(first).toHaveTextContent(
      "Tidewater Notes · 12:34 · 3 Dec 2026 · 1 word",
    );
    expect(second).toHaveTextContent(
      "Saltmarsh Workshop · 1:02:45 · 1 Dec 2026 · 0 words",
    );
    expect(
      within(first).getByRole("img", {
        name: "Thumbnail of Why harbours silt up",
      }),
    ).toHaveAttribute("src", THUMBNAIL);
    expect(screen.getByRole("region", { name: "Videos" })).toHaveTextContent(
      "Videos3",
    );
  });

  it("groups the videos by channel, each with its number of videos, total time and last day", async () => {
    api.learning.addVideo({
      title: "First of the channel",
      channelId: "UCtide",
      durationSeconds: 754,
      day: "2026-11-20",
    });
    api.learning.addVideo({
      title: "A clinker dinghy",
      channel: "Saltmarsh Workshop",
      durationSeconds: 3765,
      day: "2026-12-01",
    });
    api.learning.addVideo({
      title: "Second of the channel",
      channelId: "UCtide",
      durationSeconds: 754,
      day: "2026-12-03",
    });
    renderLearning({ view: "videos", panel: null });
    await videoList();

    fireEvent.click(screen.getByRole("radio", { name: "By channel" }));

    const groups = screen
      .getByRole("region", { name: "Videos" })
      .querySelectorAll("details");
    expect(
      [...groups].map((group) => group.querySelector("summary")?.textContent),
    ).toEqual([
      "Tidewater Notes2 videos · 25 min · Last watched 3 Dec 2026",
      "Saltmarsh Workshop1 video · 1 h 3 min · Last watched 1 Dec 2026",
    ]);
    expect(
      rowTitles(
        screen.getByRole("list", { name: "Videos of Tidewater Notes" }),
      ),
    ).toEqual(["Second of the channel", "First of the channel"]);
    expect(
      rowTitles(
        screen.getByRole("list", { name: "Videos of Saltmarsh Workshop" }),
      ),
    ).toEqual(["A clinker dinghy"]);

    expect(
      screen.getByRole("list", { name: "Videos of Saltmarsh Workshop" }),
    ).toHaveTextContent("A clinker dinghy1:02:45 · 1 Dec 2026 · 0 words");

    fireEvent.click(screen.getByRole("radio", { name: "By date" }));

    expect(rowTitles(await videoList())).toHaveLength(3);
  });

  it("opens the panel of a video from its row", async () => {
    const id = api.learning.addVideo({ title: "Why harbours silt up" });
    const rendered = renderLearning({ view: "videos", panel: null });

    fireEvent.click(
      within(await videoList()).getByRole("button", {
        name: "Why harbours silt up",
      }),
    );

    expect(rendered.location()).toEqual({
      view: "videos",
      panel: { kind: "video", id },
    });
    expect(await findPanel("Why harbours silt up")).toBeInTheDocument();
  });
});

describe("adding a video from a pasted link", () => {
  it.each([
    `https://www.youtube.com/watch?v=${YOUTUBE_ID}`,
    `https://youtu.be/${YOUTUBE_ID}`,
    `https://www.youtube.com/shorts/${YOUTUBE_ID}`,
    `https://m.youtube.com/watch?v=${YOUTUBE_ID}`,
    `https://www.youtube.com/watch?v=${YOUTUBE_ID}&t=42s&list=PLx0123456789`,
  ])("previews %s and adds the video as watched today", async (link) => {
    api.learning.videoLookups.set(link, FROM_DATA_API);
    renderLearning({ view: "videos", panel: null });

    paste(link);

    expect(screen.getByRole("status")).toHaveTextContent(LOOKING_UP);
    const preview = await findPreview();
    expect(api.learning.requestedVideoLinks).toEqual([link]);
    expect(
      within(preview).getByRole("img", {
        name: "Thumbnail of Why harbours silt up",
      }),
    ).toHaveAttribute("src", THUMBNAIL);
    expect(
      within(preview).getByRole("heading", { name: "Why harbours silt up" }),
    ).toBeInTheDocument();
    expect(preview).toHaveTextContent("Tidewater Notes");
    expect(preview).toHaveTextContent("12:34");
    expect(
      within(preview).queryByRole("textbox", { name: "Duration" }),
    ).not.toBeInTheDocument();
    expect(within(preview).getByLabelText("Watched on")).toHaveValue(TODAY);
    expect(within(preview).getByLabelText("Watched on")).toHaveAttribute(
      "max",
      TODAY,
    );
    expect(preview).not.toHaveTextContent("Already watched");

    fireEvent.click(addButton(preview));

    expect(rowTitles(await videoList())).toEqual(["Why harbours silt up"]);
    expect(lastPostedVideo()).toEqual({
      youtubeId: YOUTUBE_ID,
      title: "Why harbours silt up",
      channel: "Tidewater Notes",
      channelId: "UCtidewaternotes000000001",
      durationSeconds: 754,
      thumbnailUrl: THUMBNAIL,
      day: TODAY,
    });
    await waitFor(() => {
      expect(linkField()).toHaveValue("");
    });
    expect(
      screen.queryByRole("region", { name: "Video to add" }),
    ).not.toBeInTheDocument();
    expect(await videoList()).toHaveTextContent(
      "Tidewater Notes · 12:34 · 4 Dec 2026 · 0 words",
    );
  });

  it.each([
    ["harbour lights season 2", "not_a_link"],
    ["https://vimeo.com/123456789", "another_site"],
    [`https://music.youtube.com/watch?v=${YOUTUBE_ID}`, "youtube_music"],
    ["https://www.youtube.com/playlist?list=PLx0123456789", "not_a_video"],
  ] as const)("says clearly why %s is refused", async (link, reason) => {
    api.learning.videoLookups.set(link, { outcome: "refused", reason });
    renderLearning({ view: "videos", panel: null });

    paste(link);

    expect(await screen.findByRole("alert", {}, SEARCH_WAIT)).toHaveTextContent(
      LINK_REFUSALS[reason],
    );
    expect(
      screen.queryByRole("region", { name: "Video to add" }),
    ).not.toBeInTheDocument();
  });

  it("says when YouTube does not know the video", async () => {
    api.learning.videoLookups.set(WATCH_LINK, { outcome: "unknown_video" });
    renderLearning({ view: "videos", panel: null });

    paste(WATCH_LINK);

    expect(await screen.findByRole("alert", {}, SEARCH_WAIT)).toHaveTextContent(
      UNKNOWN_VIDEO,
    );
  });

  it("asks for the duration when there is no key, says why, and enables Add once it is typed", async () => {
    api.learning.videoLookups.set(WATCH_LINK, FROM_OEMBED);
    renderLearning({ view: "videos", panel: null });
    paste(WATCH_LINK);
    const preview = await findPreview();
    const duration = within(preview).getByRole("textbox", { name: "Duration" });

    expect(preview).toHaveTextContent(
      "No YouTube key is set, so YouTube gives no duration. Type the duration to add the video.",
    );
    expect(
      within(preview).getByRole("heading", { name: "Why harbours silt up" }),
    ).toBeInTheDocument();
    expect(addButton(preview)).toBeDisabled();

    type(duration, "12:6");

    expect(addButton(preview)).toBeDisabled();
    expect(duration).toHaveAccessibleDescription(
      "Type the duration as YouTube shows it, such as 12:34 or 1:02:45.",
    );

    type(duration, "12:34");

    expect(addButton(preview)).toBeEnabled();
    fireEvent.click(addButton(preview));

    expect(await videoList()).toHaveTextContent("Tidewater Notes · 12:34");
    expect(lastPostedVideo()).toMatchObject({
      durationSeconds: 754,
      channelId: null,
    });
  });

  it.each([
    [
      "key_refused",
      "YouTube refused the key of LifeOS, so it gives no duration.",
    ],
    [
      "quota_used_up",
      "Today's YouTube allowance is used up, so it gives no duration.",
    ],
    ["youtube_unreachable", "YouTube didn't answer in time for the duration."],
    [
      "no_duration",
      "YouTube gives no duration for this video, as for a live one.",
    ],
  ] as const)("says why the duration is to be typed: %s", async (gap, text) => {
    api.learning.videoLookups.set(WATCH_LINK, { ...FROM_OEMBED, gap });
    renderLearning({ view: "videos", panel: null });

    paste(WATCH_LINK);

    expect(await findPreview()).toHaveTextContent(text);
  });

  it("asks for the title, the channel and the duration when YouTube cannot be reached", async () => {
    api.learning.videoLookups.set(WATCH_LINK, FROM_NOWHERE);
    renderLearning({ view: "videos", panel: null });
    paste(WATCH_LINK);
    const preview = await findPreview();

    expect(preview).toHaveTextContent(
      "YouTube can't be reached. Type the title, the channel and the duration to add the video anyway.",
    );
    expect(addButton(preview)).toBeDisabled();

    type(
      within(preview).getByRole("textbox", { name: "Title" }),
      "A typed title",
    );
    type(within(preview).getByRole("textbox", { name: "Duration" }), "25");

    expect(addButton(preview)).toBeDisabled();

    type(
      within(preview).getByRole("textbox", { name: "Channel" }),
      "A channel",
    );
    fireEvent.click(addButton(preview));

    expect(await videoList()).toHaveTextContent(
      "A channel · 25:00 · 4 Dec 2026 · 0 words",
    );
    expect(lastPostedVideo()).toMatchObject({
      title: "A typed title",
      channel: "A channel",
      durationSeconds: 1500,
      thumbnailUrl: THUMBNAIL,
    });
  });

  it("says when the video was already watched, and adds it again as another entry", async () => {
    api.learning.addVideo({
      title: "Why harbours silt up",
      youtubeId: YOUTUBE_ID,
      day: "2026-11-28",
    });
    api.learning.videoLookups.set(WATCH_LINK, FROM_DATA_API);
    renderLearning({ view: "videos", panel: null });
    paste(WATCH_LINK);
    const preview = await findPreview();

    expect(preview).toHaveTextContent("Already watched on 28 Nov 2026");

    fireEvent.click(addButton(preview));

    await waitFor(() => {
      expect(api.learning.videoCount()).toBe(2);
    });
    expect(rowTitles(await videoList())).toEqual([
      "Why harbours silt up",
      "Why harbours silt up",
    ]);
  });

  it("adds the video on an earlier day when the date is changed", async () => {
    api.learning.videoLookups.set(WATCH_LINK, FROM_DATA_API);
    renderLearning({ view: "videos", panel: null });
    paste(WATCH_LINK);
    const preview = await findPreview();

    fireEvent.change(within(preview).getByLabelText("Watched on"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.click(addButton(preview));

    expect(await videoList()).toHaveTextContent("1 Dec 2026");
    expect(lastPostedVideo()).toMatchObject({ day: "2026-12-01" });
  });

  it("gives up the preview with Cancel", async () => {
    api.learning.videoLookups.set(WATCH_LINK, FROM_DATA_API);
    renderLearning({ view: "videos", panel: null });
    paste(WATCH_LINK);

    fireEvent.click(
      within(await findPreview()).getByRole("button", { name: "Cancel" }),
    );

    expect(linkField()).toHaveValue("");
    expect(
      screen.queryByRole("region", { name: "Video to add" }),
    ).not.toBeInTheDocument();
    expect(api.learning.videoCount()).toBe(0);
  });

  it("says when the lookup itself failed, and tries again on request", async () => {
    api.learning.videoLookups.set(WATCH_LINK, FROM_DATA_API);
    api.learning.videoLookupDown = true;
    renderLearning({ view: "videos", panel: null });
    paste(WATCH_LINK);

    expect(
      await screen.findByText(PREVIEW_FAILED, {}, SEARCH_WAIT),
    ).toBeInTheDocument();

    api.learning.videoLookupDown = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await findPreview()).toHaveTextContent("Why harbours silt up");
  });
});

describe("the panel of a video", () => {
  async function openVideo(): Promise<{ id: number; panel: HTMLElement }> {
    const id = api.learning.addVideo({
      title: "Why harbours silt up",
      youtubeId: YOUTUBE_ID,
      durationSeconds: 754,
      day: "2026-12-03",
    });
    renderLearning({ view: "videos", panel: { kind: "video", id } });
    const panel = await findPanel("Why harbours silt up");
    await within(panel).findByText("Viewing");
    return { id, panel };
  }

  it("shows the video with its channel, duration, day and a link that opens YouTube in a new tab", async () => {
    const { panel } = await openVideo();

    expect(panel).toHaveTextContent("Tidewater Notes");
    expect(panel).toHaveTextContent("12:34 · Watched 3 Dec 2026");
    const link = within(panel).getByRole("link", { name: OPEN_ON_YOUTUBE });
    expect(link).toHaveAttribute("href", WATCH_LINK);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
    expect(panel).toHaveTextContent(NO_WORD_IN_VIDEO);
  });

  it("edits the day and the duration", async () => {
    const { id, panel } = await openVideo();
    const save = within(panel).getByRole("button", { name: "Save" });

    expect(save).toBeDisabled();

    fireEvent.change(within(panel).getByLabelText("Watched on"), {
      target: { value: "2026-12-01" },
    });
    type(within(panel).getByRole("textbox", { name: "Duration" }), "13:20");
    fireEvent.click(save);

    await waitFor(() => {
      expect(api.learning.videoDetail(id)).toMatchObject({
        day: "2026-12-01",
        durationSeconds: 800,
      });
    });
    expect(
      await within(panel).findAllByText("13:20 · Watched 1 Dec 2026"),
    ).not.toHaveLength(0);
  });

  it("refuses a duration that YouTube would not show", async () => {
    const { panel } = await openVideo();
    const duration = within(panel).getByRole("textbox", { name: "Duration" });

    type(duration, "13:2");

    expect(within(panel).getByRole("button", { name: "Save" })).toBeDisabled();
    expect(duration).toHaveAccessibleDescription(
      "Type the duration as YouTube shows it, such as 12:34 or 1:02:45.",
    );
  });

  it("removes the video after a confirmation that names its word sightings", async () => {
    const { id, panel } = await openVideo();
    api.learning.vocabulary.addWord({
      term: "silt",
      senses: [
        {
          translation: "limon",
          sightings: [
            { place: { kind: "video", videoId: id }, day: "2026-12-03" },
          ],
        },
      ],
    });

    fireEvent.click(
      within(panel).getByRole("button", { name: "Remove video" }),
    );

    expect(within(panel).getByRole("alert")).toHaveTextContent(
      'Remove "Why harbours silt up"',
    );

    fireEvent.click(within(panel).getByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(api.learning.videoCount()).toBe(0);
    });
    expect(await screen.findByText(NO_VIDEO)).toBeInTheDocument();
  });

  it("lists the words met in the video and opens one", async () => {
    const id = api.learning.addVideo({ title: "Why harbours silt up" });
    const wordId = api.learning.vocabulary.addWord({
      term: "silt",
      senses: [
        {
          translation: "limon",
          sightings: [{ place: { kind: "video", videoId: id }, day: TODAY }],
        },
      ],
    });
    const rendered = renderLearning({
      view: "videos",
      panel: { kind: "video", id },
    });
    const panel = await findPanel("Why harbours silt up");
    const words = await within(panel).findByRole("list", {
      name: "Words of the video",
    });

    expect(words).toHaveTextContent("siltlimon");

    fireEvent.click(within(words).getByRole("button", { name: "silt" }));

    expect(rendered.location()).toEqual({
      view: "vocabulary",
      panel: { kind: "word", id: wordId },
    });
  });

  it("adds a word to the video from “+ Word”", async () => {
    const { panel } = await openVideo();

    fireEvent.click(within(panel).getByRole("button", { name: "+ Word" }));

    const wordPanel = await findPanel("Add a word");
    expect(wordPanel).toHaveTextContent("Why harbours silt up");
  });
});

describe("a word met in a video, in the Vocabulary view", () => {
  it("is shown with its video, which the filter offers and the word panel opens", async () => {
    const id = api.learning.addVideo({ title: "Why harbours silt up" });
    api.learning.vocabulary.addWord({
      term: "silt",
      senses: [
        {
          translation: "limon",
          sightings: [{ place: { kind: "video", videoId: id }, day: TODAY }],
        },
      ],
    });
    renderLearning({ view: "vocabulary", panel: null });

    const list = await screen.findByRole("list", { name: "Vocabulary" });

    expect(list).toHaveTextContent("Why harbours silt up · 4 Dec 2026");
    expect(
      screen.queryByRole("group", { name: ENGLISH_WEEK_TITLE }),
    ).not.toBeInTheDocument();
  });
});

describe("the English time of the week", () => {
  it("adds the series time and the video time against the goal, on the Series and the Videos views", async () => {
    const series = watchedTheOffice(api);
    api.learning.watch(series, 1, 3, "2026-12-02");
    api.learning.watch(series, 1, 4, "2026-12-03", {
      audioLanguage: "french",
      subtitles: "none",
    });
    api.learning.addVideo({
      title: "Why harbours silt up",
      durationSeconds: 754,
      day: "2026-12-01",
    });
    api.learning.addVideo({
      title: "Last week",
      durationSeconds: 3000,
      day: "2026-11-29",
    });
    renderLearning({ view: "videos", panel: null });

    const band = await screen.findByRole("group", { name: ENGLISH_WEEK_TITLE });

    await within(band).findByText("53 min of 5 h");
    expect(band).toHaveTextContent(
      "Series 40 min (1 episode) · Videos 13 min (1 video)",
    );
    expect(band).toHaveTextContent("An episode counts as 40 min");
    expect(band).toHaveTextContent("This week · Mon–Sun");
    expect(within(band).getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "18",
    );

    fireEvent.click(screen.getByRole("radio", { name: "Series" }));

    expect(
      await within(
        await screen.findByRole("group", { name: ENGLISH_WEEK_TITLE }),
      ).findByText("53 min of 5 h"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Books" }));

    expect(
      screen.queryByRole("group", { name: ENGLISH_WEEK_TITLE }),
    ).not.toBeInTheDocument();
  });

  it("follows the goal and grows when a video is added", async () => {
    api.learning.englishGoalHours = 2;
    api.learning.videoLookups.set(WATCH_LINK, {
      ...FROM_DATA_API,
      durationSeconds: 3600,
    });
    renderLearning({ view: "videos", panel: null });
    const band = await screen.findByRole("group", { name: ENGLISH_WEEK_TITLE });
    await within(band).findByText("0 min of 2 h");

    paste(WATCH_LINK);
    fireEvent.click(addButton(await findPreview()));

    expect(await within(band).findByText("1 h of 2 h")).toBeInTheDocument();
    expect(within(band).getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "50",
    );
  });
});
