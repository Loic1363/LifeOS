# Garmin Connect Personal API

Reference for the design of the Garmin import. It records what Garmin documents and what one probe of the project lead's account returned on 2026-11-13. It holds field names, types and structure only. The only real values are the dates of the oldest and newest records.

Each finding is marked:
- **confirmed by probe**: seen in a real response from the account.
- **documented only**: stated by Garmin, not seen in a response.
- **not available**: neither documented nor observed.

## Sources

| Source | Address | Content |
| --- | --- | --- |
| Overview | https://developer.garmin.com/gc-developer-program/personal/personal-api/ | Key creation, token call |
| FAQ | https://developer.garmin.com/gc-developer-program/personal/personal-faq/ | Audience, key expiry, token lifetime, refresh |
| Swagger docs | https://developer.garmin.com/gc-developer-program/personal/swagger-docs/ | OpenAPI 3.0.1 document "Garmin Connect Personal API" 1.0.0, embedded in the page script: 26 GET paths, 109 schemas |
| Sample | https://github.com/garmin/connect-personal-api-python | Official Python client and CLI (Apache-2.0) |

Where the OpenAPI document and the real responses disagree, this page follows the responses and says so.

## Answers to the eight questions

| # | Question | Answer | Status |
| --- | --- | --- | --- |
| 1 | Sleep score | `sleepScores.overall.value` (integer) with `sleepScores.overall.qualifierKey` (string), in the sleep resource. Every observed value is an integer from 0 to 100. Garmin documents no range. Duration is `sleepTimeSeconds`. Stages are `deepSleepSeconds`, `lightSleepSeconds`, `remSleepSeconds` and `awakeSleepSeconds`, plus a sub-score per stage. See [Sleep](#sleep). | confirmed by probe |
| 2 | Steps, resting HR, HR, stress, Body Battery | Daily summaries v2 has all five in one call: `movement.steps.value`, `heartRate.restingValue`, `heartRate.minValue`/`maxValue`, `stress.avgLevel`/`maxLevel` and `bodyBattery.*`. Dedicated resources exist for each. See [Daily summaries](#daily-summaries-v2) through [Body Battery](#body-battery). | confirmed by probe |
| 3 | Activities | The search returns a JSON array of `SummarizedActivityDTO`. A run has `activityType.typeKey = "running"`. Distance is `distance` (m) and duration is `duration` (s). There is no pace field: derive it from `averageSpeed` (m/s). HR fields are `averageHR` and `maxHR`. The FIT file comes from `GET /download-service/files/activity/{activityId}` as a ZIP holding `<activityId>_ACTIVITY.fit`. See [Activities](#activities). | confirmed by probe |
| 4 | Weight, body composition | Weight in kg, from `weight/all` and `weight/range`. The body composition fields exist (`bmi`, `bodyFat`, `bodyWater`, `boneMass`, `muscleMass`, `visceralFat`, `metabolicAge`, `physiqueRating`) but were null on every entry of this account, because the entries are manual. See [Weight](#weight-and-body-composition). | weight: confirmed by probe; body composition: documented only |
| 5 | Oldest date, maximum range | All wellness data starts on 2026-04-16 (the first night is 2026-04-17). Nothing exists 1 or 2 years back. Range limits per resource are in [Limits](#limits). | confirmed by probe |
| 6 | Time zones | A day is the user's local calendar day, from local midnight to local midnight, given as `calendarDate` `yyyy-MM-dd`. Timestamps come in GMT/local pairs, in four different encodings. See [Dates and time zones](#dates-and-time-zones). | confirmed by probe |
| 7 | Identifiers | Activities: `activityId` (int64) and `activityUUID`. Sleep: `id`. Daily summary: `uuid`. Weight: `samplePk` (only in `weight/range`). The other daily resources have no identifier: their key is the calendar date. See [Identifiers](#identifiers-for-de-duplication). | confirmed by probe |
| 8 | Rate limits | None documented, no rate-limit header returned, no HTTP 429 during 56 requests sent 1.5 s apart. | not available |

## Authentication

**Key** (documented only). The account owner creates the key on the Personal API Key page of Garmin Connect Web, after accepting the Terms and Conditions, with an expiry of 30, 90, 180 or 365 days. The key is shown once. Garmin emails about a week before it expires. Deleting the key invalidates it and every token issued from it.

**Token** (confirmed by probe):
- `POST https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token`
- Headers: `Authorization: ApiKey <key>`, `Accept: */*`. No body.
- Response: HTTP 200, `Content-Type: text/plain`. The whole body is the access token, a JWT of three segments. It is not JSON.
- JWT claim names: `managed_status`, `client_ecosystem`, `scope`, `iss`, `revocation_eligibility`, `client_type`, `exp`, `iat`, `garmin_guid`, `jti`, `client_id`. `exp − iat` is 24.00 hours.
- Lifetime: 24 hours, or until the key expires if that comes first (FAQ). There is no refresh token: ask for a new token. The sample reuses a token only while more than one hour of it remains.

**Data calls** (confirmed by probe):
- `GET https://personal.connectapi.garmin.com<path>`
- Headers: `Authorization: Bearer <token>`, `Accept: application/json`.
- A second server, `https://personal.connectapi.garmin.cn`, is listed for China accounts (documented only).
- A revoked token returns 401 and the sample does not retry (documented only).

## Limits

| Resource | Documented maximum | Probe |
| --- | --- | --- |
| Steps daily | 28 days | 28 days → 200; 29 days → 400 |
| Stress daily | 28 days | 29 days → 400 |
| Hydration daily | 31 days | not tested |
| Sleep summaries | 31 days | 32 days → 200; 93 days → 400 (true limit between 32 and 92 days) |
| Body Battery reports | 31 days | 32 days → 400 |
| Daily summaries v2 | 1 year | 365 days → 200; 367 days → 400 |
| HRV daily | none | 226 days → 200 |
| Weight all | none | 226 days → 200; 366 days → 400 |
| Weight range | none | 92 days → 200 |
| Activity search | `limit` default 99 (sample: 20) | `limit=20` → 200; maximum `limit` not tested |
| Single-date resources | one date per call | — |

- An over-range request returns HTTP 400 with the body `{}`.
- Rate limits: not available. The FAQ and the overview name no quota. The sample has no retry or backoff. Every response carried only `cache-control`, `cf-cache-status`, `cf-ray`, `content-encoding`, `content-type`, `date`, `pragma`, `referrer-policy`, `server`, `x-content-type-options`, `x-frame-options` and `x-xss-protection`.

## Terms

Documented only:
- The FAQ says the Personal API is for "individual Garmin users who want programmatic access to their own data" and "is not intended for commercial applications serving multiple end users".
- The Terms and Conditions are accepted on the key creation page inside Garmin Connect, which requires sign-in. No public page states rules on retention, local storage or redistribution. This exploration did not read those terms, so what they say about keeping data locally is unknown.
- The sample is licensed under Apache-2.0.

## Dates and time zones

Confirmed by probe:
- **Day**: `calendarDate` is a `yyyy-MM-dd` string for the user's local calendar day. In daily summaries v2, `wellnessChronology.startTimestampLocal` is local midnight of `calendarDate` and `endTimestampLocal` is the next local midnight.
- **Night**: a sleep belongs to the local date of its wake-up. `calendarDate` equals the local date of `sleepEndTimestampLocal`.
- **Encodings** differ by resource:

| Encoding | Example mask | Where |
| --- | --- | --- |
| ISO without offset, GMT/local pair | `9999-99-99T99:99:99.9` | daily summaries v2, user summary, Body Battery reports, daily heart rate, activity detail `summaryDTO`, `metadataDTO` dates |
| Space-separated, no offset | `9999-99-99 99:99:99` | activity search `startTimeLocal`, `startTimeGMT`, `endTimeGMT` |
| Epoch milliseconds (integer) | — | sleep `sleep*TimestampGMT`/`Local`, weight `date`/`timestampGMT`, weight average `from`/`until`, activity `beginTimestamp`, heart rate and Body Battery sample timestamps |
| ISO without offset, no pair | `9999-99-99T99:99:99.999` | HRV `createTimeStamp`, sleep need `timestampGmt` |

- The OpenAPI document gives sleep and weight timestamps as `date-time` strings, but they arrive as integers.
- "Local" epoch values (sleep `*Local`, weight `date`) are local wall time encoded as if it were UTC. Local minus GMT is always a whole number of quarter hours, so the difference is the UTC offset at that moment.
- **Explicit offsets**: Body Battery events `timezoneOffset` (milliseconds), nap `napStartTimeOffset`/`napEndTimeOffset` (minutes).
- **Named zone**: activity detail `timeZoneUnitDTO.timeZone` is an IANA name. User settings `timeZone` is an IANA name and matched the activity's zone. Activity search items carry no zone, only the local/GMT pair.

## Identifiers for de-duplication

Confirmed by probe:

| Record | Identifier | Natural key |
| --- | --- | --- |
| Activity | `activityId` (int64; same value in search, detail and download path); `activityUUID` (UUID string in search, `{ uuid }` object in detail) | — |
| Activity file | ZIP entry `<activityId>_ACTIVITY.fit` | activityId |
| Sleep | `id` (int64, unique per night) | `calendarDate` (one per night) |
| Daily summary v2 | `uuid` (unique per day) | `calendarDate` |
| User summary (one day) | `userDailySummaryId` (int64), `uuid` | `calendarDate` |
| Weight entry | `samplePk` (int64), only in `weight/range` items `latestWeight` and `allWeightMetrics`; absent from `weight/all` | `timestampGMT` |
| Steps, stress, HRV, heart rate | none | `calendarDate` |
| Body Battery report | none | `date` |

Records for recent days are recomputed. Sleep carries `sleepWindowConfirmationType` with `…_final` variants, and HRV carries a `createTimeStamp`. A record seen once can therefore change on a later read for the same key (documented only, by field meaning).

## Resources

All paths are GET. All date parameters are `yyyy-MM-dd` and ranges are inclusive. Probe dates: "recent" is 2026-11-06 to 2026-11-12; history probes were 3 months back (2026-08-06 to 08-12), around the first day (2026-04-10 to 04-23), 1 year back (2025-11-06 to 11-12) and 2 years back (2024-11-06 to 11-12).

### Sleep

`/sleep-service/sleep/dailySleepSummariesByDate?startDate=&endDate=` returns an array of `DailySleepDTO`. `/sleep-service/sleep/dailySleep?date=` returns one `DailySleepDTO`, without `dailyNapDTOS`. Both confirmed by probe.

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | int64 | Sleep record identifier |
| `userProfilePK` | int64 | Owner |
| `calendarDate` | string `yyyy-MM-dd` | Local date of wake-up; **null on placeholder rows** (see below) |
| `sleepTimeSeconds` | int | Measured sleep, excluding naps and awake time |
| `napTimeSeconds` | int | Sum of naps on that date |
| `deepSleepSeconds`, `lightSleepSeconds`, `remSleepSeconds`, `awakeSleepSeconds`, `unmeasurableSleepSeconds` | int | Stage durations. `sleepTimeSeconds` is within 60 s of deep + light + REM. Window length = `sleepTimeSeconds` + `awakeSleepSeconds` |
| `sleepStartTimestampGMT`, `sleepEndTimestampGMT` | int (epoch ms) | Sleep window, UTC |
| `sleepStartTimestampLocal`, `sleepEndTimestampLocal` | int (epoch ms, local-shifted) | Sleep window, local wall time |
| `sleepWindowConfirmed` | bool | Window confirmed |
| `sleepWindowConfirmationType` | string | `unconfirmed`, `device_confirmed`, `manually_confirmed`, `auto_confirmed`, `auto_confirmed_final`, `off_wrist`, `enhanced_confirmed`, `enhanced_confirmed_final` |
| `sleepScores.overall.value` | int | **Sleep score**, observed 0–100 |
| `sleepScores.overall.qualifierKey` | string | Qualifier of the score |
| `sleepScores.{deepPercentage, lightPercentage, remPercentage}` | object | `value` (int, percent of sleep), `qualifierKey`, `optimalStart`, `optimalEnd` (int), `idealStartInSeconds`, `idealEndInSeconds` (number) |
| `sleepScores.{totalDuration, stress, awakeCount, restlessness}` | object | `qualifierKey`, `optimalStart`, `optimalEnd` (int); no `value` |
| `sleepScoreFeedback`, `sleepScoreInsight`, `sleepScorePersonalizedInsight` | string enum | Score feedback codes (enumerated in the OpenAPI document) |
| `avgHeartRate`, `avgSleepStress`, `averageRespirationValue`, `lowestRespirationValue`, `highestRespirationValue` | number | Night averages |
| `awakeCount` | int | Awakenings |
| `deviceRemCapable`, `sleepFromDevice`, `retro` | bool | Source flags (`retro` is not in the OpenAPI document) |
| `sleepNeed`, `nextSleepNeed` | object | `calendarDate`, `deviceId`, `timestampGmt`, `baseline`, `actual` (int, minutes), feedback and adjustment codes |
| `dailyNapDTOS[]` | array | `calendarDate`, `napTimeSec`, `napStartTimestampGMT`/`napEndTimestampGMT` (ISO), `napStartTimeOffset`/`napEndTimeOffset` (minutes), `napSource` (0 automatic, 1 device, 2 Garmin Connect) |

- Null in this account: `autoSleepStart/EndTimestampGMT`, `sleepQualityTypePK`, `sleepResultTypePK`, and every SpO2 field (the device does not record SpO2 during sleep).
- **Placeholder rows**: for a date without sleep, the range call can return an item with `calendarDate` null and only `deviceRemCapable`, `retro` and `nextSleepNeed` set. The day before the first night produced such a row.
- **History**: first night 2026-04-17, newest probed 2026-11-12. Nothing 1 or 2 years back: HTTP 200 with an empty array.

### Daily summaries v2

`/usersummary-service/v2/dailysummaries?startDate=&endDate=` returns `{ data: UserDailySummaryV2DTO[] }`, one item per day with data, up to 1 year per call. Confirmed by probe. Garmin's convention: dates are unqualified ISO strings and durations are in milliseconds.

| Group | Fields (type) |
| --- | --- |
| Identity | `uuid` (string), `userProfilePk` (int64), `calendarDate` (string), `source` (`garmin`/`fitbit`), `includesWellnessData`, `includesActivityData` (bool) |
| `wellnessChronology` | `startTimestampGmt`, `startTimestampLocal`, `endTimestampGmt`, `endTimestampLocal` (ISO), `totalDurationInMillis` (int) |
| `movement` | `steps`, `floorsAscended`, `floorsDescended`, `pushes`, each `{ goal, value, distanceInMeters }` |
| `calories` | `burnedResting`, `burnedActive`, `burnedTotal` (int); `consumed*` when food is logged |
| `heartRate` | `minValue`, `maxValue` (2-min averages), `restingValue` (int, bpm), `alertCount` |
| `intensityMinutes` | `goal` (weekly), `moderate`, `vigorous` (int) |
| `stress` | `avgLevel`, `maxLevel` (int, 0–100), `*Proportion` (number), `*DurationInMillis` (int), `qualifier` (string) |
| `bodyBattery` | `minValue`, `maxValue`, `chargedValue`, `drainedValue`, `latestValue` (int, documented scale 5–100), `endOfDayValue` (value before sleep), `featureVersion`, `dynamicFeedbackEvent`, `endOfDayDynamicFeedbackEvent`, `activityEvents[]` (`eventType`, `eventStartTimeGmt`, `eventStartTimeLocal`, `durationInMillis`, `bodyBatteryImpact`, `feedbackType`, `shortFeedback`, `deviceId`) |
| `respiration` | `avgValue`, `minValue`, `maxValue`, `latestValue` (int, breaths/min), `latestTimestampGmt`, `algorithmVersion` |
| `pulseOx`, `hydration`, `jetLag` | Present; mostly empty in this account |

- **History**: 2026-04-16 to 2026-11-12. The year-long window 2025-11-06 to 2026-11-05 returned only days from 2026-04-16 on. The window 2024-11-06 to 2025-11-05 returned `{ data: [] }`.

### Steps

`/usersummary-service/stats/steps/daily/{startDate}/{endDate}` returns an array of `{ calendarDate, totalSteps (int), totalDistance (int, m), stepGoal (int) }`. Confirmed by probe.

- **History**: 2026-04-16 to 2026-11-12. Empty array 1 and 2 years back.
- The same steps value is in daily summaries v2 `movement.steps.value` and user summary `totalSteps`.

### Heart rate

`/wellness-service/wellness/dailyHeartRate?date=` returns one `DailyHeartRateDTO`. Confirmed by probe.

| Field | Type | Meaning |
| --- | --- | --- |
| `calendarDate` | string | Local day |
| `startTimestampGMT`, `endTimestampGMT`, `startTimestampLocal`, `endTimestampLocal` | ISO string | Day bounds (the OpenAPI document shows objects; strings arrive) |
| `restingHeartRate`, `minHeartRate`, `maxHeartRate`, `lastSevenDaysAvgRestingHeartRate` | int | bpm |
| `heartRateValueDescriptors[]` | `{ index, key }` | Keys `timestamp`, `heartrate` |
| `heartRateValues[]` | `[epoch ms, int]` | One sample every 120 s (720 a day) |

- Resting heart rate is also in daily summaries v2 `heartRate.restingValue` and user summary `restingHeartRate` (with `minAvgHeartRate`, `maxAvgHeartRate`).
- **History**: 2026-04-16 has resting heart rate but no samples. Each probed day from 2026-04-17 on (2026-08-12, 2026-11-12) has both. A day without data returns 200 with only `userProfilePK` and `calendarDate` (seen on 2026-04-15 and 1 and 2 years back).
- `/biometric-service/heartRateZones/v2` (zone configuration) was not probed: documented only.

### Stress

`/usersummary-service/stats/stress/daily/{startDate}/{endDate}` returns an array of `{ calendarDate, values: { overallStressLevel, highStressDuration, mediumStressDuration, lowStressDuration, restStressDuration } }`. All values are int; durations are in seconds. Confirmed by probe.

- **History**: 2026-04-16 to 2026-11-12. Empty array 1 and 2 years back.
- The same data, in milliseconds, is in daily summaries v2 `stress`, and in seconds in user summary `averageStressLevel`, `maxStressLevel` and `*StressDuration`.

### Body Battery

`/wellness-service/wellness/bodyBattery/reports/daily?startDate=&endDate=[&chunks=]` returns an array of `BodyBatteryDailyReportDTO`. Confirmed by probe. The `chunks` parameter is undocumented and was not used.

| Field | Type | Meaning |
| --- | --- | --- |
| `date` | string | Local day |
| `charged`, `drained` | int | Daily gain and loss (0–100 scale) |
| `startTimestampGMT`, `endTimestampGMT`, `startTimestampLocal`, `endTimestampLocal` | ISO string | Reporting window |
| `bodyBatteryValueDescriptorDTOList[]` | `{ bodyBatteryValueDescriptorIndex, bodyBatteryValueDescriptorKey }` | Keys `timestamp`, `bodyBatteryLevel` |
| `bodyBatteryValuesArray[]` | `[epoch ms, int]` | Level samples (about six a day) |
| `bodyBatteryActivityEvent[]` | object | `eventType` (`ACTIVITY`, `SLEEP`, `STRESS`, `RECOVERY`, `NAP`), `eventStartTimeGmt`, `timezoneOffset` (ms), `durationInMilliseconds`, `bodyBatteryImpact`, `feedbackType`, `shortFeedback` |
| `bodyBatteryDynamicFeedbackEvent`, `endOfDayBodyBatteryDynamicFeedbackEvent` | object | `eventTimestampGmt`, `bodyBatteryLevel` (string), feedback types |

- **Placeholder rows**: every date returns a row, even 1 and 2 years before any data. A placeholder has `charged`, `drained`, the timestamps and the descriptor list set to null, and value rows `[timestamp, null]`. A real day is one where `charged` is not null.
- **History**: first real day 2026-04-16, newest probed 2026-11-12.
- Daily totals are also in daily summaries v2 `bodyBattery` and user summary `bodyBattery*Value` (including `bodyBatteryAtWakeTime` and `bodyBatteryDuringSleep`).

### HRV

`/hrv-service/hrv/daily/{fromDate}/{toDate}` returns `{ userProfilePk, hrvSummaries[] }`. Each summary has `calendarDate`, `weeklyAvg`, `lastNightAvg`, `lastNight5MinHigh` (int, ms), `baseline { lowUpper, balancedLow, balancedUpper, markerValue }`, `status` (`NONE`, `POOR`, `LOW`, `UNBALANCED`, `BALANCED`, `INVALID`), `feedbackPhrase` and `createTimeStamp` (ISO, no offset). Confirmed by probe.

- **History**: first night 2026-04-17, newest probed 2026-11-12. A 226-day range returned every recorded night in the range in one call. With no data the call returns **HTTP 204 with an empty body**, not an empty array.
- `/hrv-service/hrv/{calendarDate}` (night detail) was not probed: documented only.

### User summary (one day)

`/usersummary-service/usersummary/daily?calendarDate=` returns one flat `UserDailySummaryDto`. Confirmed by probe. It has the v2 content with flat names and durations in seconds: `totalSteps`, `restingHeartRate`, `minHeartRate`, `maxHeartRate`, `averageStressLevel`, `bodyBatteryHighestValue`, `bodyBatteryLowestValue`, `bodyBatteryAtWakeTime`, `sleepingSeconds`, `activeSeconds`, `highlyActiveSeconds`, `sedentarySeconds`, the `*Kilocalories` fields, `floorsAscended`, `wellnessStartTimeGmt`/`Local` and `wellnessEndTimeGmt`/`Local`. Identifiers are `userDailySummaryId` and `uuid`. It covers one day per call, so daily summaries v2 is the efficient form for history.

### Activities

**Search** (confirmed by probe): `/activitylist-service/activities/search/activities` returns a bare JSON array of `SummarizedActivityDTO`.

- Parameters (documented): `start` (offset, default 0), `limit` (default 99), `sortOrder` (`asc`/`desc`, default `desc`), `sortBy` (default `startLocal`), `startDate`, `endDate`, `activityType` (parent key, for example `running`), `activitySubType` (for example `trail_running`), `eventType`, `excludeChildren` (default true), `favorite`, `search`, plus distance, duration, elevation, geographic and dive filters.
- Pagination: offset and limit. A page shorter than `limit` is the last one.
- Probed: `start=0&limit=20` and `start=0&limit=1&sortOrder=asc`.

| Field | Type | Meaning |
| --- | --- | --- |
| `activityId` | int64 | Identifier |
| `activityUUID` | string (UUID) | Second identifier |
| `activityName` | string | Name |
| `startTimeLocal`, `startTimeGMT`, `endTimeGMT` | string `yyyy-MM-dd HH:mm:ss` | Start and end; no offset |
| `beginTimestamp` | int64 | Start, epoch ms UTC (equals `startTimeGMT`) |
| `activityType` | `{ typeId, typeKey, parentTypeId }` | **Run: `typeKey = "running"`** (`typeId` 1, `parentTypeId` 17, meaning a top-level type). Subtypes such as `trail_running` have a parent `running` (documented) |
| `sportTypeId` | int | Sport identifier |
| `eventType` | `{ typeId, typeKey }` | race, training, uncategorized… |
| `distance` | number | Meters |
| `duration`, `elapsedDuration`, `movingDuration` | number | Seconds |
| `averageSpeed`, `maxSpeed`, `avgGradeAdjustedSpeed` | number | m/s. **Pace = 1000 / averageSpeed seconds per km** (no pace field) |
| `fastestSplit_1000`, `fastestSplit_1609`, `fastestSplit_5000`, `fastestSplit_10000` | number | Best time over 1 km, 1 mile, 5 km and 10 km; present only when covered; not in the OpenAPI document (unit assumed seconds) |
| `averageHR`, `maxHR` | number | bpm |
| `hrTimeInZone_1` … `hrTimeInZone_5` | number | Time per HR zone; not in the OpenAPI document (unit assumed seconds) |
| `calories`, `bmrCalories` | number | kcal |
| `elevationGain`, `elevationLoss`, `minElevation`, `maxElevation`, `avgElevation` | number | Meters |
| `averageRunningCadenceInStepsPerMinute`, `maxRunningCadenceInStepsPerMinute`, `steps` | number | Running dynamics |
| `avgStrideLength`, `avgVerticalOscillation`, `avgGroundContactTime`, `avgVerticalRatio` | number | cm, cm, ms, percent |
| `avgPower`, `maxPower`, `normPower`, `powerTimeInZone_1…5` | number | Watts / time |
| `aerobicTrainingEffect`, `anaerobicTrainingEffect`, `trainingEffectLabel` | number / string | Training effect |
| `moderateIntensityMinutes`, `vigorousIntensityMinutes`, `differenceBodyBattery` | int | Daily-load links |
| `startLatitude`, `startLongitude`, `endLatitude`, `endLongitude`, `locationName` | number / string | Location (personal; not needed for LifeOS) |
| `splitSummaries[]` | object | `splitType`, `noOfSplits`, `distance`, `duration`, `averageSpeed`, … per split type |
| `manualActivity`, `isManualActivity`, `parent`, `isParent`, `parentId` | bool / int64 | Manual entry, multisport parent |
| `owner*`, `privacy`, `manufacturer`, `lapCount` | — | Owner and device information |

**Detail** (confirmed by probe): `/activity-service/activity/{activityId}` returns `ActivitySummaryDTO`:
- `activityId`, `activityUUID { uuid }`, `activityName`, `userProfileId`, `activityTypeDTO`, `eventTypeDTO`
- `timeZoneUnitDTO { timeZone }` (IANA)
- `metadataDTO`: `fileFormat.formatKey` (`fit` for this run; documented values `tcx`, `gpx`, `deviceXml`, `hst`, `axm`, `kml`, `fit`), `isOriginal`, `uploadedDate`, `lastUpdateDate`, `manualActivity`, `trimmed`, `childIds`
- `summaryDTO`: ISO `startTimeLocal`/`startTimeGMT`, `distance`, `duration`, `movingDuration`, `elapsedDuration`, `averageSpeed`, `averageMovingSpeed`, `maxSpeed`, `averageHR`, `maxHR`, `minHR`, `averageRunCadence`, `strideLength`, `groundContactTime`, `verticalOscillation`, `trainingEffect`, `directWorkoutFeel`, `directWorkoutRpe`, `steps`
- `splitSummaries[]`

**File** (confirmed by probe): `/download-service/files/activity/{activityId}` with `Accept: application/zip, application/x-zip-compressed, application/octet-stream` returns HTTP 200, `Content-Type: application/x-zip-compressed`.
- The ZIP holds one deflated entry named `<activityId>_ACTIVITY.fit`.
- The entry has a 14-byte FIT header with the `.FIT` signature.
- The file is the original upload, so a non-FIT upload would come back in its own format, as `metadataDTO.fileFormat` tells (documented).

Other activity endpoints, documented only:
- `/activity-service/activity/{activityId}/workouts`
- `/activity-service/activity/activityTypes/simple` (listed by the sample, not in the OpenAPI document)
- `/wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}`: probed, returns an empty array for this account

**History**: oldest activity 2026-04-16 (search with `sortOrder=asc&limit=1`), newest 2026-05-25. The whole list fits in one page of 20.

### Weight and body composition

`/weight-service/weight/all/{startDate}/{endDate}` returns an array of `DateWeightDTO`:

| Field | Type | Meaning |
| --- | --- | --- |
| `calendarDate` | string | Local date |
| `date` | int (epoch ms, local-shifted) | Local time of the entry (the OpenAPI document says date-time) |
| `timestampGMT` | int (epoch ms) | UTC time of the entry |
| `weight` | number | Kilograms |
| `bmi`, `bodyFat`, `bodyWater`, `boneMass`, `muscleMass`, `physiqueRating`, `visceralFat`, `metabolicAge` | number / null | Body composition; null on every entry here |
| `weightDelta` | number / null | Change since previous entry |

`/weight-service/weight/range/{startDate}/{endDate}?includeAll=true` returns `WeightRangeDTO`:
- `dailyWeightSummaries[]`: `summaryDate`, `numOfWeightEntries`, `minWeight`, `maxWeight`, `latestWeight`, `allWeightMetrics[]`. Entries add `samplePk` (int64) and `sourceType` (string), which are not in the OpenAPI document.
- `totalAverage`: `from`/`until` as epoch ms, plus averages.
- `previousDateWeight`, `nextDateWeight`

**Status**: weight confirmed by probe; body composition documented only (all fields null for manual entries).

**History**: oldest entry 2026-04-16, newest 2026-08-18.

`/goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}` (weight goal) was not probed: documented only.

### User settings

`/userprofile-service/userprofile/settings` returns `UserSettingsDTO`. Confirmed by probe. Fields: `displayName`, `preferredLocale`, `measurementSystem`, `firstDayOfWeek { dayId, dayName, sortOrder, isPossibleFirstDay }`, `numberFormat`, `timeFormat`/`dateFormat`/`powerFormat`/`heartRateFormat` (`{ formatId, formatKey, minFraction, maxFraction, groupingUsed, displayFormat }`), `timeZone` (IANA), `hydrationMeasurementUnit`, `hydrationContainers[]`, golf units, training days.

### Other resources

| Path | Content | Status |
| --- | --- | --- |
| `/usersummary-service/stats/hydration/daily/{startDate}/{endDate}` | Daily hydration, up to 31 days | probed: empty array for this account |
| `/nutrition-service/food/logs/{date}` | Food log and nutrition goals | documented only |
| `/wellness-service/wellness/daily/spo2acclimation/{calendarDate}` | Daily SpO2 | documented only |
| `/fitnessage-service/fitnessage/v2/{calendarDate}` | Fitness age | documented only |
| `/metrics-service/metrics/maxmet/daily/{startDate}/{endDate}` | VO2 max (listed by the sample, not in the OpenAPI document) | documented only |
| `/periodichealth-service/menstrualcycle/summary/{calendarDate}`, `/dayview/{calendarDate}` | Menstrual cycle | documented only |

## History depth

| Resource | Oldest | Newest probed | 1 year back | 2 years back |
| --- | --- | --- | --- | --- |
| Daily summaries v2 | 2026-04-16 | 2026-11-12 | none | none |
| Steps | 2026-04-16 | 2026-11-12 | empty | empty |
| Stress | 2026-04-16 | 2026-11-12 | empty | empty |
| Body Battery | 2026-04-16 | 2026-11-12 | placeholders | placeholders |
| Heart rate | 2026-04-16 (resting only), samples from 2026-04-17 | 2026-11-12 | stub | stub |
| Sleep | 2026-04-17 | 2026-11-12 | empty | empty |
| HRV | 2026-04-17 | 2026-11-12 | 204 | 204 |
| Activities | 2026-04-16 | 2026-05-25 | — | — |
| Weight | 2026-04-16 | 2026-08-18 | — | — |

- The account's Garmin history starts on 2026-04-16. With the limits above, the whole wellness history fits in one daily summaries v2 call, eight sleep calls (31 days each) and one activity page.
- How far back Garmin would serve data for an older account is not available: no limit is documented, and this account has nothing older to test.
