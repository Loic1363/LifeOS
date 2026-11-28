import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  FRESH_START_REPOSITORY,
  type FreshStartRepository,
} from "../../application/fresh-start/fresh-start-repository.js";
import {
  MAINTENANCE_GATE,
  type MaintenanceGate,
} from "../../application/fresh-start/maintenance-gate.js";
import { ResetStatistics } from "../../application/fresh-start/reset-statistics.js";
import { UndoReset } from "../../application/fresh-start/undo-reset.js";
import { MilestonesRunner } from "../../application/milestones/milestones-runner.js";
import {
  PASSWORD_CHECK,
  type PasswordCheck,
  UPDATER_CLIENT,
  type UpdaterClient,
} from "../../application/updates/updates-ports.js";
import { ClockModule } from "../clock/clock.module.js";
import { MilestonesModule } from "../milestones/milestones.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { UpdatesModule } from "../updates/updates.module.js";
import { FreshStartController } from "./fresh-start.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule, UpdatesModule, MilestonesModule],
  controllers: [FreshStartController],
  providers: [
    {
      provide: ResetStatistics,
      useFactory: (
        repository: FreshStartRepository,
        updater: UpdaterClient,
        passwords: PasswordCheck,
        gate: MaintenanceGate,
        runner: MilestonesRunner,
        clock: Clock,
      ) =>
        new ResetStatistics(
          repository,
          updater,
          passwords,
          gate,
          runner,
          clock,
        ),
      inject: [
        FRESH_START_REPOSITORY,
        UPDATER_CLIENT,
        PASSWORD_CHECK,
        MAINTENANCE_GATE,
        MilestonesRunner,
        CLOCK,
      ],
    },
    {
      provide: UndoReset,
      useFactory: (
        repository: FreshStartRepository,
        updater: UpdaterClient,
        passwords: PasswordCheck,
        gate: MaintenanceGate,
        clock: Clock,
      ) => new UndoReset(repository, updater, passwords, gate, clock),
      inject: [
        FRESH_START_REPOSITORY,
        UPDATER_CLIENT,
        PASSWORD_CHECK,
        MAINTENANCE_GATE,
        CLOCK,
      ],
    },
  ],
})
export class FreshStartModule {}
