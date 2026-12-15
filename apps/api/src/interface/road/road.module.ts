import { Logger, Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import { GetRoadMapTile } from "../../application/road-map/get-road-map-tile.js";
import {
  ROAD_MAP_ARCHIVE,
  type RoadMapArchive,
} from "../../application/road-map/road-map-archive.js";
import { GetRoadDay } from "../../application/road/get-road-day.js";
import {
  ROAD_ACCESS,
  ROAD_LOG,
  type RoadAccess,
  type RoadLog,
} from "../../application/road/road-source.js";
import { ClockModule } from "../clock/clock.module.js";
import {
  ROAD_CONFIGURATION,
  type RoadConfiguration,
} from "../configuration/road-configuration.js";
import {
  ROAD_MAP_CONFIGURATION,
  type RoadMapConfiguration,
} from "../configuration/road-map-configuration.js";
import { createRoadAccess } from "./road-access.js";
import { createRoadMapArchive, roadMapNoticeOf } from "./road-map-access.js";
import { RoadMapController } from "./road-map.controller.js";
import { RoadController } from "./road.controller.js";

export const ROAD_LOG_CONTEXT = "RoadData";

@Module({
  imports: [ClockModule],
  controllers: [RoadController, RoadMapController],
  providers: [
    {
      provide: ROAD_LOG,
      useValue: {
        warn: (message: string) => {
          Logger.warn(message, ROAD_LOG_CONTEXT);
        },
      } satisfies RoadLog,
    },
    {
      provide: ROAD_ACCESS,
      useFactory: (
        configuration: RoadConfiguration,
        clock: Clock,
        log: RoadLog,
      ): RoadAccess =>
        createRoadAccess({
          configuration,
          clock,
          log,
          notice: (message) => {
            Logger.log(message, ROAD_LOG_CONTEXT);
          },
        }),
      inject: [ROAD_CONFIGURATION, CLOCK, ROAD_LOG],
    },
    {
      provide: GetRoadDay,
      useFactory: (access: RoadAccess, clock: Clock) =>
        new GetRoadDay(access, clock),
      inject: [ROAD_ACCESS, CLOCK],
    },
    {
      provide: ROAD_MAP_ARCHIVE,
      useFactory: async (
        configuration: RoadMapConfiguration,
        log: RoadLog,
      ): Promise<RoadMapArchive> => {
        const archive = createRoadMapArchive(configuration, log);
        const notice = await roadMapNoticeOf(configuration, archive);
        if (notice !== null) {
          Logger.log(notice, ROAD_LOG_CONTEXT);
        }
        return archive;
      },
      inject: [ROAD_MAP_CONFIGURATION, ROAD_LOG],
    },
    {
      provide: GetRoadMapTile,
      useFactory: (archive: RoadMapArchive) => new GetRoadMapTile(archive),
      inject: [ROAD_MAP_ARCHIVE],
    },
  ],
})
export class RoadModule {}
