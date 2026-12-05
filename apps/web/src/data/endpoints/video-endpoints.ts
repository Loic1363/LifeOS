import {
  englishWeekSchema,
  videoDetailSchema,
  videoListResponseSchema,
  videoPreviewResponseSchema,
  type EnglishWeek,
  type VideoDetail,
  type VideoInput,
  type VideoListResponse,
  type VideoPreviewResponse,
  type VideoUpdateInput,
} from "@lifeos/contracts";
import {
  DELETE_REQUEST,
  jsonBody,
  requestJson,
  requestNothing,
} from "../http/request";

const VIDEOS = "/learning/videos";
const ENGLISH_WEEK = "/learning/english-week";

export function previewVideo(link: string): Promise<VideoPreviewResponse> {
  const query = new URLSearchParams({ url: link });
  return requestJson(
    videoPreviewResponseSchema,
    `${VIDEOS}/preview?${query.toString()}`,
  );
}

export function fetchVideoList(): Promise<VideoListResponse> {
  return requestJson(videoListResponseSchema, VIDEOS);
}

export function fetchVideo(id: number): Promise<VideoDetail> {
  return requestJson(videoDetailSchema, `${VIDEOS}/${String(id)}`);
}

export function postVideo(input: VideoInput): Promise<VideoDetail> {
  return requestJson(videoDetailSchema, VIDEOS, jsonBody("POST", input));
}

export function putVideo(
  id: number,
  input: VideoUpdateInput,
): Promise<VideoDetail> {
  return requestJson(
    videoDetailSchema,
    `${VIDEOS}/${String(id)}`,
    jsonBody("PUT", input),
  );
}

export function deleteVideo(id: number): Promise<void> {
  return requestNothing(`${VIDEOS}/${String(id)}`, DELETE_REQUEST);
}

export function fetchEnglishWeek(): Promise<EnglishWeek> {
  return requestJson(englishWeekSchema, ENGLISH_WEEK);
}
