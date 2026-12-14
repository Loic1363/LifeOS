import { z } from "zod";
import {
  calendarDateSchema,
  instantSchema,
  isoWeekSchema,
} from "../common/calendar.js";

export const ROAD_STATES = [
  "ready",
  "empty",
  "not_configured",
  "unavailable",
] as const;
export const ROAD_SOURCES = ["dawarich", "demo"] as const;
export const ROAD_UNAVAILABLE_REASONS = [
  "unreachable",
  "timed_out",
  "key_refused",
  "refused",
  "server_error",
  "unexpected_response",
] as const;

export const ROAD_TRACK_POINTS_MAX = 600;
export const ROAD_COORDINATE_DECIMALS = 5;
export const ROAD_WEEK_DAYS = 7;
export const ROAD_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export const roadSourceSchema = z.enum(ROAD_SOURCES);
export const roadUnavailableReasonSchema = z.enum(ROAD_UNAVAILABLE_REASONS);

export const roadLatitudeSchema = z.number().min(-90).max(90);
export const roadLongitudeSchema = z.number().min(-180).max(180);
export const roadCoordinateSchema = z.tuple([
  roadLatitudeSchema,
  roadLongitudeSchema,
]);

export const roadFiguresSchema = z.strictObject({
  distanceMeters: z.int().min(0),
  durationSeconds: z.int().min(0),
});

export const roadDayFiguresSchema = z.strictObject({
  distanceMeters: z.int().min(0),
  durationSeconds: z.int().min(0),
  drives: z.int().min(0),
});

export const roadTrackSchema = z
  .strictObject({
    lines: z.array(z.array(roadCoordinateSchema).min(2)),
  })
  .refine(
    (track) =>
      track.lines.reduce((points, line) => points + line.length, 0) <=
      ROAD_TRACK_POINTS_MAX,
    `must hold at most ${String(ROAD_TRACK_POINTS_MAX)} points`,
  );

export const roadStopSchema = z.strictObject({
  name: z.string().min(1).nullable(),
  named: z.boolean(),
  arrivedAt: instantSchema,
  leftAt: instantSchema,
  latitude: roadLatitudeSchema.nullable(),
  longitude: roadLongitudeSchema.nullable(),
});

export const roadCitySchema = z.strictObject({
  name: z.string().min(1),
  country: z.string().min(1).nullable(),
});

export const roadWeekDaySchema = z.strictObject({
  date: calendarDateSchema,
  ...roadFiguresSchema.shape,
});

export const roadWeekSchema = z.strictObject({
  isoWeek: isoWeekSchema,
  days: z.array(roadWeekDaySchema).length(ROAD_WEEK_DAYS),
});

export const roadMonthSchema = z.strictObject({
  month: z.string().regex(ROAD_MONTH_PATTERN, "must be a month in YYYY-MM"),
  ...roadFiguresSchema.shape,
});

export const roadYearSchema = z.strictObject({
  year: z.int().min(1).max(9999),
  distanceMeters: z.int().min(0),
});

const periodFields = {
  week: roadWeekSchema,
  month: roadMonthSchema,
  year: roadYearSchema,
};

export const roadReadyDaySchema = z.strictObject({
  state: z.literal("ready"),
  date: calendarDateSchema,
  source: roadSourceSchema,
  day: roadDayFiguresSchema,
  track: roadTrackSchema,
  stops: z.array(roadStopSchema),
  cities: z.array(roadCitySchema),
  ...periodFields,
});

export const roadEmptyDaySchema = z.strictObject({
  state: z.literal("empty"),
  date: calendarDateSchema,
  source: roadSourceSchema,
  ...periodFields,
});

export const roadNotConfiguredDaySchema = z.strictObject({
  state: z.literal("not_configured"),
  date: calendarDateSchema,
});

export const roadUnavailableDaySchema = z.strictObject({
  state: z.literal("unavailable"),
  date: calendarDateSchema,
  reason: roadUnavailableReasonSchema,
});

export const roadDayResponseSchema = z.discriminatedUnion("state", [
  roadReadyDaySchema,
  roadEmptyDaySchema,
  roadNotConfiguredDaySchema,
  roadUnavailableDaySchema,
]);

export type RoadState = (typeof ROAD_STATES)[number];
export type RoadSourceName = z.infer<typeof roadSourceSchema>;
export type RoadUnavailableReason = z.infer<typeof roadUnavailableReasonSchema>;
export type RoadCoordinate = z.infer<typeof roadCoordinateSchema>;
export type RoadFigures = z.infer<typeof roadFiguresSchema>;
export type RoadDayFigures = z.infer<typeof roadDayFiguresSchema>;
export type RoadTrack = z.infer<typeof roadTrackSchema>;
export type RoadStop = z.infer<typeof roadStopSchema>;
export type RoadCity = z.infer<typeof roadCitySchema>;
export type RoadWeekDay = z.infer<typeof roadWeekDaySchema>;
export type RoadWeek = z.infer<typeof roadWeekSchema>;
export type RoadMonth = z.infer<typeof roadMonthSchema>;
export type RoadYear = z.infer<typeof roadYearSchema>;
export type RoadReadyDay = z.infer<typeof roadReadyDaySchema>;
export type RoadEmptyDay = z.infer<typeof roadEmptyDaySchema>;
export type RoadNotConfiguredDay = z.infer<typeof roadNotConfiguredDaySchema>;
export type RoadUnavailableDay = z.infer<typeof roadUnavailableDaySchema>;
export type RoadDayResponse = z.infer<typeof roadDayResponseSchema>;
