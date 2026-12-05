import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  Video,
  VideoDetails,
  VideoEdit,
} from "../../domain/learning/video.js";

export interface VideoRepository {
  list(): Promise<readonly Video[]>;
  find(id: number): Promise<Video | null>;
  findByYoutubeId(youtubeId: string): Promise<readonly Video[]>;
  findBetween(from: CalendarDate, to: CalendarDate): Promise<readonly Video[]>;
  add(details: VideoDetails): Promise<Video>;
  update(id: number, edit: VideoEdit): Promise<Video | null>;
  remove(id: number): Promise<boolean>;
  removeAll(): Promise<void>;
}

export const VIDEO_REPOSITORY = Symbol("VideoRepository");
