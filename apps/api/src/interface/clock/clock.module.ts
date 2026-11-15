import { Module } from "@nestjs/common";
import { CLOCK } from "../../application/clock.js";
import { SystemClock } from "../../infrastructure/clock/system-clock.js";

@Module({
  providers: [{ provide: CLOCK, useClass: SystemClock }],
  exports: [CLOCK],
})
export class ClockModule {}
