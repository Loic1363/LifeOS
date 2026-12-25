import {
  type AddBookInput,
  type AddSeriesInput,
  type BookSearchQuery,
  type BookUpdateInput,
  type CalendarEventFields,
  type CalendarFields,
  type DayFields,
  type DayPath,
  type DayRangeQuery,
  type EnglishWeekQuery,
  type FilesContentQuery,
  type FilesFolderInput,
  type FilesListQuery,
  type FilesPasswordInput,
  type FilesPinInput,
  type FilesPinOrderInput,
  type FilesPinPath,
  type FilesRenameInput,
  type FilesRestoreInput,
  type FilesSearchQuery,
  type FilesSubfoldersQuery,
  type FilesTextQuery,
  type FilesThumbnailQuery,
  type FilesTransferInput,
  type FilesTrashInput,
  type FilesTrashItemPath,
  type FilesUnlockInput,
  type FilesUploadQuery,
  type GarminActivitiesQuery,
  type GainsShownRequest,
  type GarminDayRangeQuery,
  type GoalsResponse,
  type GymDayPath,
  type GymExerciseInput,
  type GymOverviewQuery,
  type GymRoutineFields,
  type GymRoutineOrderInput,
  type GymWorkoutFields,
  type InsightsPath,
  type InsightsQuery,
  type LearningDayPath,
  type NewSenseInput,
  type NewWordInput,
  type NextViewingInput,
  type OccurrencesQuery,
  type DayMarksQuery,
  type NewPlanInput,
  type PlanDayQuery,
  type PlanInput,
  type PlanPreviewInput,
  type PlanOccurrenceActionInput,
  type PlanOccurrencePath,
  type PlanStatisticsQuery,
  type PlanStatusInput,
  type ReadingProgressInput,
  type ReadingProgressPath,
  type RecordIdPath,
  type RoadMapTilePath,
  type RoadMapTileQuery,
  type RunningWeeksQuery,
  type PeopleSeenQuery,
  type ProfileInput,
  type ScoreHistoryQuery,
  type ScoreQuery,
  type SocialQuery,
  type SeriesSearchQuery,
  type SenseUpdateInput,
  type SeriesUpdateInput,
  type SettingsInput,
  type StatisticsChartInput,
  type StatisticsChartOrderInput,
  type StatisticsAftermathQuery,
  type StatisticsBestDaysQuery,
  type StatisticsDriversQuery,
  type StatisticsInsightsQuery,
  type StatisticsProgressQuery,
  type StatisticsStartInput,
  type SightingInput,
  type SightingUpdateInput,
  type VocabularyLookupQuery,
  type ViewingInput,
  type ViewingUpdateInput,
  type WeekPath,
  type WeekProgressQuery,
  type WeekRangeQuery,
  type WeightRangeQuery,
  type VideoInput,
  type VideoPreviewQuery,
  type VideoUpdateInput,
  type WordListQuery,
  type WordMatchQuery,
  addBookInputSchema,
  addSeriesInputSchema,
  bookSearchQuerySchema,
  bookUpdateInputSchema,
  calendarEventInputSchema,
  calendarInputSchema,
  dayInputSchema,
  dayPathSchema,
  dayRangeQuerySchema,
  englishWeekQuerySchema,
  filesContentQuerySchema,
  filesFolderInputSchema,
  filesListQuerySchema,
  filesPasswordInputSchema,
  filesPinInputSchema,
  filesPinOrderInputSchema,
  filesPinPathSchema,
  filesRenameInputSchema,
  filesRestoreInputSchema,
  filesSearchQuerySchema,
  filesSubfoldersQuerySchema,
  filesTextQuerySchema,
  filesThumbnailQuerySchema,
  filesTransferInputSchema,
  filesTrashInputSchema,
  filesTrashItemPathSchema,
  filesUnlockInputSchema,
  filesUploadQuerySchema,
  garminActivitiesQuerySchema,
  garminDayRangeQuerySchema,
  gainsShownRequestSchema,
  goalsSchema,
  gymDayPathSchema,
  gymExerciseInputSchema,
  gymOverviewQuerySchema,
  gymRoutineInputSchema,
  gymRoutineOrderInputSchema,
  gymWorkoutInputSchema,
  insightsPathSchema,
  insightsQuerySchema,
  learningDayPathSchema,
  newSenseInputSchema,
  newWordInputSchema,
  nextViewingInputSchema,
  occurrencesQuerySchema,
  dayMarksQuerySchema,
  newPlanInputSchema,
  planDayQuerySchema,
  planInputSchema,
  planPreviewInputSchema,
  planOccurrenceActionInputSchema,
  planOccurrencePathSchema,
  planStatisticsQuerySchema,
  planStatusInputSchema,
  readingProgressInputSchema,
  readingProgressPathSchema,
  recordIdPathSchema,
  roadMapTilePathSchema,
  roadMapTileQuerySchema,
  runningWeeksQuerySchema,
  peopleSeenQuerySchema,
  profileInputSchema,
  scoreHistoryQuerySchema,
  scoreQuerySchema,
  seriesSearchQuerySchema,
  socialQuerySchema,
  senseUpdateInputSchema,
  seriesUpdateInputSchema,
  settingsInputSchema,
  statisticsAftermathQuerySchema,
  statisticsBestDaysQuerySchema,
  statisticsChartInputSchema,
  statisticsChartOrderInputSchema,
  statisticsDriversQuerySchema,
  statisticsInsightsQuerySchema,
  statisticsProgressQuerySchema,
  statisticsStartInputSchema,
  sightingInputSchema,
  sightingUpdateInputSchema,
  vocabularyLookupQuerySchema,
  viewingInputSchema,
  viewingUpdateInputSchema,
  weekPathSchema,
  weekProgressQuerySchema,
  weekRangeQuerySchema,
  weightRangeQuerySchema,
  videoInputSchema,
  videoPreviewQuerySchema,
  videoUpdateInputSchema,
  wordListQuerySchema,
  wordMatchQuerySchema,
  type InstallInput,
  type NoticeSeenInput,
  type PasswordOnlyInput,
  type RegistryTokenExpiryInput,
  type ResetInput,
  type UndoResetInput,
  type ReleasesTokenInput,
  type SkipVersionInput,
  type UpdatePreferencesInput,
  type VersionPath,
  installInputSchema,
  noticeSeenInputSchema,
  passwordOnlyInputSchema,
  registryTokenExpiryInputSchema,
  resetInputSchema,
  undoResetInputSchema,
  releasesTokenInputSchema,
  skipVersionInputSchema,
  updatePreferencesInputSchema,
  versionPathSchema,
} from "@lifeos/contracts";
import { ZodValidationPipe } from "./zod-validation.pipe.js";

export const dayPathPipe = new ZodValidationPipe<DayPath>(dayPathSchema);

export const roadMapTilePathPipe = new ZodValidationPipe<RoadMapTilePath>(
  roadMapTilePathSchema,
);

export const roadMapTileQueryPipe = new ZodValidationPipe<RoadMapTileQuery>(
  roadMapTileQuerySchema,
);

export const dayRangeQueryPipe = new ZodValidationPipe<DayRangeQuery>(
  dayRangeQuerySchema,
);

export const dayInputPipe = new ZodValidationPipe<DayFields>(dayInputSchema);

export const goalsPipe = new ZodValidationPipe<GoalsResponse>(goalsSchema);

export const settingsPipe = new ZodValidationPipe<SettingsInput>(
  settingsInputSchema,
);

export const profileInputPipe = new ZodValidationPipe<ProfileInput>(
  profileInputSchema,
);

export const gainsShownPipe = new ZodValidationPipe<GainsShownRequest>(
  gainsShownRequestSchema,
);

export const weekPathPipe = new ZodValidationPipe<WeekPath>(weekPathSchema);

export const weekProgressQueryPipe = new ZodValidationPipe<WeekProgressQuery>(
  weekProgressQuerySchema,
);

export const weekRangeQueryPipe = new ZodValidationPipe<WeekRangeQuery>(
  weekRangeQuerySchema,
);

export const weightRangeQueryPipe = new ZodValidationPipe<WeightRangeQuery>(
  weightRangeQuerySchema,
);

export const garminDayRangeQueryPipe =
  new ZodValidationPipe<GarminDayRangeQuery>(garminDayRangeQuerySchema);

export const garminActivitiesQueryPipe =
  new ZodValidationPipe<GarminActivitiesQuery>(garminActivitiesQuerySchema);

export const runningWeeksQueryPipe = new ZodValidationPipe<RunningWeeksQuery>(
  runningWeeksQuerySchema,
);

export const peopleSeenQueryPipe = new ZodValidationPipe<PeopleSeenQuery>(
  peopleSeenQuerySchema,
);

export const socialQueryPipe = new ZodValidationPipe<SocialQuery>(
  socialQuerySchema,
);

export const scoreQueryPipe = new ZodValidationPipe<ScoreQuery>(
  scoreQuerySchema,
);

export const scoreHistoryQueryPipe = new ZodValidationPipe<ScoreHistoryQuery>(
  scoreHistoryQuerySchema,
);

export const recordIdPathPipe = new ZodValidationPipe<RecordIdPath>(
  recordIdPathSchema,
);

export const calendarInputPipe = new ZodValidationPipe<CalendarFields>(
  calendarInputSchema,
);

export const calendarEventInputPipe =
  new ZodValidationPipe<CalendarEventFields>(calendarEventInputSchema);

export const occurrencesQueryPipe = new ZodValidationPipe<OccurrencesQuery>(
  occurrencesQuerySchema,
);

export const dayMarksQueryPipe = new ZodValidationPipe<DayMarksQuery>(
  dayMarksQuerySchema,
);

export const seriesSearchQueryPipe = new ZodValidationPipe<SeriesSearchQuery>(
  seriesSearchQuerySchema,
);

export const addSeriesInputPipe = new ZodValidationPipe<AddSeriesInput>(
  addSeriesInputSchema,
);

export const seriesUpdateInputPipe = new ZodValidationPipe<SeriesUpdateInput>(
  seriesUpdateInputSchema,
);

export const viewingInputPipe = new ZodValidationPipe<ViewingInput>(
  viewingInputSchema,
);

export const nextViewingInputPipe = new ZodValidationPipe<NextViewingInput>(
  nextViewingInputSchema,
);

export const viewingUpdateInputPipe = new ZodValidationPipe<ViewingUpdateInput>(
  viewingUpdateInputSchema,
);

export const bookSearchQueryPipe = new ZodValidationPipe<BookSearchQuery>(
  bookSearchQuerySchema,
);

export const addBookInputPipe = new ZodValidationPipe<AddBookInput>(
  addBookInputSchema,
);

export const bookUpdateInputPipe = new ZodValidationPipe<BookUpdateInput>(
  bookUpdateInputSchema,
);

export const readingProgressInputPipe =
  new ZodValidationPipe<ReadingProgressInput>(readingProgressInputSchema);

export const readingProgressPathPipe =
  new ZodValidationPipe<ReadingProgressPath>(readingProgressPathSchema);

export const learningDayPathPipe = new ZodValidationPipe<LearningDayPath>(
  learningDayPathSchema,
);

export const vocabularyLookupQueryPipe =
  new ZodValidationPipe<VocabularyLookupQuery>(vocabularyLookupQuerySchema);

export const wordMatchQueryPipe = new ZodValidationPipe<WordMatchQuery>(
  wordMatchQuerySchema,
);

export const wordListQueryPipe = new ZodValidationPipe<WordListQuery>(
  wordListQuerySchema,
);

export const videoPreviewQueryPipe = new ZodValidationPipe<VideoPreviewQuery>(
  videoPreviewQuerySchema,
);

export const videoInputPipe = new ZodValidationPipe<VideoInput>(
  videoInputSchema,
);

export const videoUpdateInputPipe = new ZodValidationPipe<VideoUpdateInput>(
  videoUpdateInputSchema,
);

export const englishWeekQueryPipe = new ZodValidationPipe<EnglishWeekQuery>(
  englishWeekQuerySchema,
);

export const newWordInputPipe = new ZodValidationPipe<NewWordInput>(
  newWordInputSchema,
);

export const newSenseInputPipe = new ZodValidationPipe<NewSenseInput>(
  newSenseInputSchema,
);

export const sightingInputPipe = new ZodValidationPipe<SightingInput>(
  sightingInputSchema,
);

export const sightingUpdateInputPipe =
  new ZodValidationPipe<SightingUpdateInput>(sightingUpdateInputSchema);

export const senseUpdateInputPipe = new ZodValidationPipe<SenseUpdateInput>(
  senseUpdateInputSchema,
);

export const gymExerciseInputPipe = new ZodValidationPipe<GymExerciseInput>(
  gymExerciseInputSchema,
);

export const gymRoutineInputPipe = new ZodValidationPipe<GymRoutineFields>(
  gymRoutineInputSchema,
);

export const gymRoutineOrderInputPipe =
  new ZodValidationPipe<GymRoutineOrderInput>(gymRoutineOrderInputSchema);

export const gymWorkoutInputPipe = new ZodValidationPipe<GymWorkoutFields>(
  gymWorkoutInputSchema,
);

export const gymDayPathPipe = new ZodValidationPipe<GymDayPath>(
  gymDayPathSchema,
);

export const gymOverviewQueryPipe = new ZodValidationPipe<GymOverviewQuery>(
  gymOverviewQuerySchema,
);

export const insightsPathPipe = new ZodValidationPipe<InsightsPath>(
  insightsPathSchema,
);

export const insightsQueryPipe = new ZodValidationPipe<InsightsQuery>(
  insightsQuerySchema,
);

export const statisticsInsightsQueryPipe =
  new ZodValidationPipe<StatisticsInsightsQuery>(statisticsInsightsQuerySchema);

export const statisticsDriversQueryPipe =
  new ZodValidationPipe<StatisticsDriversQuery>(statisticsDriversQuerySchema);

export const statisticsBestDaysQueryPipe =
  new ZodValidationPipe<StatisticsBestDaysQuery>(statisticsBestDaysQuerySchema);

export const statisticsAftermathQueryPipe =
  new ZodValidationPipe<StatisticsAftermathQuery>(
    statisticsAftermathQuerySchema,
  );

export const statisticsStartPipe = new ZodValidationPipe<StatisticsStartInput>(
  statisticsStartInputSchema,
);

export const statisticsChartInputPipe =
  new ZodValidationPipe<StatisticsChartInput>(statisticsChartInputSchema);

export const statisticsChartOrderInputPipe =
  new ZodValidationPipe<StatisticsChartOrderInput>(
    statisticsChartOrderInputSchema,
  );

export const filesContentQueryPipe = new ZodValidationPipe<FilesContentQuery>(
  filesContentQuerySchema,
);

export const filesFolderInputPipe = new ZodValidationPipe<FilesFolderInput>(
  filesFolderInputSchema,
);

export const filesListQueryPipe = new ZodValidationPipe<FilesListQuery>(
  filesListQuerySchema,
);

export const filesPasswordInputPipe = new ZodValidationPipe<FilesPasswordInput>(
  filesPasswordInputSchema,
);

export const filesPinInputPipe = new ZodValidationPipe<FilesPinInput>(
  filesPinInputSchema,
);

export const filesPinOrderInputPipe = new ZodValidationPipe<FilesPinOrderInput>(
  filesPinOrderInputSchema,
);

export const filesPinPathPipe = new ZodValidationPipe<FilesPinPath>(
  filesPinPathSchema,
);

export const filesSubfoldersQueryPipe =
  new ZodValidationPipe<FilesSubfoldersQuery>(filesSubfoldersQuerySchema);

export const filesRenameInputPipe = new ZodValidationPipe<FilesRenameInput>(
  filesRenameInputSchema,
);

export const filesRestoreInputPipe = new ZodValidationPipe<FilesRestoreInput>(
  filesRestoreInputSchema,
);

export const filesSearchQueryPipe = new ZodValidationPipe<FilesSearchQuery>(
  filesSearchQuerySchema,
);

export const filesTextQueryPipe = new ZodValidationPipe<FilesTextQuery>(
  filesTextQuerySchema,
);

export const filesThumbnailQueryPipe =
  new ZodValidationPipe<FilesThumbnailQuery>(filesThumbnailQuerySchema);

export const filesTransferInputPipe = new ZodValidationPipe<FilesTransferInput>(
  filesTransferInputSchema,
);

export const filesTrashInputPipe = new ZodValidationPipe<FilesTrashInput>(
  filesTrashInputSchema,
);

export const filesTrashItemPathPipe = new ZodValidationPipe<FilesTrashItemPath>(
  filesTrashItemPathSchema,
);

export const filesUnlockInputPipe = new ZodValidationPipe<FilesUnlockInput>(
  filesUnlockInputSchema,
);

export const filesUploadQueryPipe = new ZodValidationPipe<FilesUploadQuery>(
  filesUploadQuerySchema,
);

export const installInputPipe = new ZodValidationPipe<InstallInput>(
  installInputSchema,
);

export const updatePreferencesInputPipe =
  new ZodValidationPipe<UpdatePreferencesInput>(updatePreferencesInputSchema);

export const releasesTokenInputPipe = new ZodValidationPipe<ReleasesTokenInput>(
  releasesTokenInputSchema,
);

export const passwordOnlyInputPipe = new ZodValidationPipe<PasswordOnlyInput>(
  passwordOnlyInputSchema,
);

export const registryTokenExpiryInputPipe =
  new ZodValidationPipe<RegistryTokenExpiryInput>(
    registryTokenExpiryInputSchema,
  );

export const skipVersionInputPipe = new ZodValidationPipe<SkipVersionInput>(
  skipVersionInputSchema,
);

export const noticeSeenInputPipe = new ZodValidationPipe<NoticeSeenInput>(
  noticeSeenInputSchema,
);

export const versionPathPipe = new ZodValidationPipe<VersionPath>(
  versionPathSchema,
);

export const resetInputPipe = new ZodValidationPipe<ResetInput>(
  resetInputSchema,
);

export const undoResetInputPipe = new ZodValidationPipe<UndoResetInput>(
  undoResetInputSchema,
);

export const newPlanInputPipe = new ZodValidationPipe<NewPlanInput>(
  newPlanInputSchema,
);

export const planInputPipe = new ZodValidationPipe<PlanInput>(planInputSchema);

export const planPreviewInputPipe = new ZodValidationPipe<PlanPreviewInput>(
  planPreviewInputSchema,
);

export const planStatusInputPipe = new ZodValidationPipe<PlanStatusInput>(
  planStatusInputSchema,
);

export const planDayQueryPipe = new ZodValidationPipe<PlanDayQuery>(
  planDayQuerySchema,
);

export const planStatisticsQueryPipe =
  new ZodValidationPipe<PlanStatisticsQuery>(planStatisticsQuerySchema);

export const planOccurrencePathPipe = new ZodValidationPipe<PlanOccurrencePath>(
  planOccurrencePathSchema,
);

export const planOccurrenceActionInputPipe =
  new ZodValidationPipe<PlanOccurrenceActionInput>(
    planOccurrenceActionInputSchema,
  );

export const statisticsProgressQueryPipe =
  new ZodValidationPipe<StatisticsProgressQuery>(statisticsProgressQuerySchema);
