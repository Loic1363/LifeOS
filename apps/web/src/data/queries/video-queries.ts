import {
  VIDEO_LINK_MAX_LENGTH,
  type EnglishWeek,
  type VideoDetail,
  type VideoInput,
  type VideoListResponse,
  type VideoPreviewResponse,
  type VideoUpdateInput,
} from "@lifeos/contracts";
import {
  skipToken,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import {
  deleteVideo,
  fetchEnglishWeek,
  fetchVideo,
  fetchVideoList,
  postVideo,
  previewVideo,
  putVideo,
} from "../endpoints/video-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function isLinkToPreview(text: string): boolean {
  const typed = text.trim();
  return typed !== "" && typed.length <= VIDEO_LINK_MAX_LENGTH;
}

export function useVideoLibrary(): ServerState<VideoListResponse> {
  return useQuery({
    queryKey: queryKeys.learningVideos,
    queryFn: fetchVideoList,
  });
}

export function useVideoDetail(
  id: number | undefined,
): ServerState<VideoDetail> {
  return useQuery({
    queryKey: queryKeys.learningVideo(id ?? 0),
    queryFn: id === undefined ? skipToken : () => fetchVideo(id),
  });
}

export function useVideoPreview(
  link: string,
): ServerState<VideoPreviewResponse> {
  const typed = link.trim();
  return useQuery({
    queryKey: queryKeys.videoPreview(typed),
    queryFn: isLinkToPreview(typed) ? () => previewVideo(typed) : skipToken,
    retry: false,
    gcTime: 0,
  });
}

export function useEnglishWeek(): ServerState<EnglishWeek> {
  return useQuery({
    queryKey: queryKeys.learningEnglishWeek,
    queryFn: fetchEnglishWeek,
  });
}

export interface VideoActions {
  readonly addVideo: (input: VideoInput) => Promise<VideoDetail>;
  readonly updateVideo: (
    id: number,
    input: VideoUpdateInput,
  ) => Promise<VideoDetail>;
  readonly removeVideo: (id: number) => Promise<void>;
}

async function reloadAfterVideoChange(client: QueryClient): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.allLearning }),
    client.invalidateQueries({ queryKey: queryKeys.allVideoPreviews }),
    client.invalidateQueries({ queryKey: queryKeys.allScores }),
    client.invalidateQueries({ queryKey: queryKeys.allMilestones }),
    client.invalidateQueries({ queryKey: queryKeys.allStatistics }),
  ]);
}

async function showVideo(
  client: QueryClient,
  saved: Promise<VideoDetail>,
): Promise<VideoDetail> {
  const video = await saved;
  client.setQueryData(queryKeys.learningVideo(video.id), video);
  await reloadAfterVideoChange(client);
  return video;
}

export function videoActions(client: QueryClient): VideoActions {
  return {
    addVideo: (input) => showVideo(client, postVideo(input)),
    updateVideo: (id, input) => showVideo(client, putVideo(id, input)),
    removeVideo: async (id) => {
      await deleteVideo(id);
      client.removeQueries({ queryKey: queryKeys.learningVideo(id) });
      await reloadAfterVideoChange(client);
    },
  };
}

export function useVideoActions(): VideoActions {
  const client = useQueryClient();
  return useMemo(() => videoActions(client), [client]);
}
