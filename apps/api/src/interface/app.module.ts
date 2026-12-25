import { Module } from "@nestjs/common";
import { AboutModule } from "./about/about.module.js";
import { CalendarsModule } from "./calendars/calendars.module.js";
import { ConfigurationModule } from "./configuration/configuration.module.js";
import { DayModule } from "./day/day.module.js";
import { DrinksModule } from "./drinks/drinks.module.js";
import { FilesModule } from "./files/files.module.js";
import { FreshStartModule } from "./fresh-start/fresh-start.module.js";
import { GarminModule } from "./garmin/garmin.module.js";
import { GoalsModule } from "./goals/goals.module.js";
import { GymModule } from "./gym/gym.module.js";
import { HealthModule } from "./health/health.module.js";
import { InsightsModule } from "./insights/insights.module.js";
import { LearningModule } from "./learning/learning.module.js";
import { MilestonesModule } from "./milestones/milestones.module.js";
import { PeopleModule } from "./people/people.module.js";
import { PlansModule } from "./plans/plans.module.js";
import { ProfileModule } from "./profile/profile.module.js";
import { RecordsModule } from "./records/records.module.js";
import { RoadModule } from "./road/road.module.js";
import { ScoreModule } from "./score/score.module.js";
import { SettingsModule } from "./settings/settings.module.js";
import { SocialModule } from "./social/social.module.js";
import { StatisticsModule } from "./statistics/statistics.module.js";
import { UpdatesModule } from "./updates/updates.module.js";
import { WeightModule } from "./weight/weight.module.js";

@Module({
  imports: [
    ConfigurationModule,
    HealthModule,
    DayModule,
    PeopleModule,
    DrinksModule,
    GoalsModule,
    WeightModule,
    GarminModule,
    CalendarsModule,
    RecordsModule,
    ScoreModule,
    LearningModule,
    GymModule,
    InsightsModule,
    StatisticsModule,
    MilestonesModule,
    SettingsModule,
    SocialModule,
    ProfileModule,
    FilesModule,
    AboutModule,
    UpdatesModule,
    FreshStartModule,
    PlansModule,
    RoadModule,
  ],
})
export class AppModule {}
