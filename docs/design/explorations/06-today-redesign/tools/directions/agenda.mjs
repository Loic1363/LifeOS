import { icon } from "../icons.mjs";
import { appHeader } from "../page.mjs";
import {
  bar,
  button,
  delta,
  link,
  marker,
  pillarBars,
  planActions,
  stateMark,
  timer,
} from "../parts.mjs";

function laneCard(plan) {
  const tone = plan.flagged ? "problem" : plan.area;
  const second =
    plan.state === "done"
      ? `<p class="ag-card-note">${plan.detail}</p>`
      : `<p class="ag-card-acts">${planActions(plan)}</p>`;
  return `<li class="ag-card" data-area="${tone}" data-state="${plan.state}">
  <p class="ag-card-head">${stateMark(plan.state)}<span class="ag-card-title">${plan.title}</span></p>
  <p class="ag-card-value${plan.flagged ? " problem" : ""}">${plan.value}${plan.state === "done" ? "" : ` · ${plan.detail.charAt(0).toLowerCase()}${plan.detail.slice(1)}`}</p>
  ${second}
</li>`;
}

function lane({ openPlans, goals, calendar }) {
  const allDay = calendar
    .filter((event) => event.allDay)
    .map((event) => `<span class="ag-allday">${icon("calendar-minimalistic", "sm")}${event.title}</span>`)
    .join("");
  const plans = [...openPlans, ...goals];
  if (plans.length === 0) {
    return `<section class="ag-lane" data-check="plans">
  <div class="ag-lane-head"><h2 class="ag-h">Any time today</h2>${link("All plans")}</div>
  <p class="ag-nothing">Nothing planned today</p>
</section>`;
  }
  return `<section class="ag-lane" data-check="plans">
  <div class="ag-lane-head"><h2 class="ag-h">Any time today</h2>${allDay}${link("All plans")}</div>
  <ul class="ag-cards">${plans.map(laneCard).join("")}</ul>
</section>`;
}

function entry({ time, area, title, detail, mark = "", chip = "", size = "md" }) {
  return `<li class="ag-entry">
  <span class="ag-time">${time}</span>
  <div class="ag-block" data-area="${area}" data-size="${size}">
    <p class="ag-block-head">${mark}<span class="ag-block-title">${title}</span>${chip}</p>
    <p class="ag-block-detail">${detail}</p>
  </div>
</li>`;
}

function gap(text) {
  return `<li class="ag-gap"><span class="ag-time"></span><span class="ag-gap-strip">${text}</span></li>`;
}

function evening(event, workout) {
  return `<li class="ag-entry">
  <span class="ag-time">${event.start} – ${event.end}</span>
  <div class="ag-pair">
    <div class="ag-block" data-area="calendar" data-size="lg">
      <p class="ag-block-head">${icon("calendar-minimalistic")}<span class="ag-block-title">${event.title}</span></p>
      <p class="ag-block-detail">My calendar</p>
    </div>
    <div class="ag-block ag-block-late" data-area="gym">
      <p class="ag-block-head">${marker("gym")}<span class="ag-block-title">${workout.title}</span><span class="ag-block-when">${workout.start} – ${workout.end}</span></p>
      <p class="ag-block-detail">${workout.sets} · ${workout.duration}</p>
    </div>
  </div>
</li>`;
}

function timeline(f, longRun, calendar) {
  const { sleepNight, sleepScore, run, runRecord, outing, workout, tomorrow, nextPlan } = f;
  const sleepDetail = `${sleepNight.duration} · score <b>${sleepScore.text}</b>, ${delta({ trend: sleepScore.trend, tone: sleepScore.tone, text: sleepScore.delta })} ${sleepScore.phrase}`;
  const rows = [
    entry({
      time: `${sleepNight.from} – ${sleepNight.to}`,
      area: "sleep",
      title: "Sleep",
      detail: sleepDetail,
      mark: marker("sleep"),
      size: "lg",
    }),
  ];
  if (run !== null) {
    rows.push(gap("1 h 44 min"));
    rows.push(
      entry({
        time: `${run.from} – ${run.to}`,
        area: "activity",
        title: longRun.title,
        detail: `${run.distance} · ${run.pace} · plan of ${longRun.value}`,
        mark: stateMark("done"),
        chip: `<span class="ag-chip">${icon("medal-ribbon", "sm")}${runRecord.title}</span>`,
      }),
    );
    rows.push(
      entry({
        time: `${outing.from} – ${outing.to}`,
        area: "social",
        title: outing.title,
        detail: `with ${outing.people}`,
        mark: marker("social"),
      }),
    );
    rows.push(gap("6 h 15 min with nothing logged"));
    rows.push(evening(calendar.find((event) => !event.allDay), workout));
  }
  rows.push(`<li class="ag-now"><span class="ag-time">${f.now}</span><span class="ag-now-line"></span><span class="ag-now-label">Now</span></li>`);
  if (run === null) {
    rows.push(gap("Nothing on the calendar for the rest of the day"));
  }
  const next = [
    ...tomorrow.map(
      (event) =>
        `<li class="ag-entry" data-later="true"><span class="ag-time">${event.start} – ${event.end}</span><div class="ag-block" data-area="calendar" data-size="sm"><p class="ag-block-head">${icon("calendar-minimalistic")}<span class="ag-block-title">${event.title}</span></p></div></li>`,
    ),
    `<li class="ag-entry" data-later="true"><span class="ag-time">${nextPlan.time === null ? "Any time" : nextPlan.time.replace(" to ", " – ")}</span><div class="ag-block" data-area="${nextPlan.area}" data-size="sm"><p class="ag-block-head">${stateMark("planned")}<span class="ag-block-title">${nextPlan.title}</span><span class="ag-block-when">${nextPlan.time === null ? `${nextPlan.note} · ` : ""}${nextPlan.category} plan</span></p></div></li>`,
  ];
  return `<section class="ag-day">
  <ol class="ag-list">${rows.join("")}</ol>
  <h3 class="ag-tomorrow">Tomorrow · ${nextPlan.day}</h3>
  <ol class="ag-list">${next.join("")}</ol>
</section>`;
}

function logRow(area, label, logged, value, note = "") {
  const right = logged
    ? `<span class="ag-log-value">${value}</span>`
    : `<span class="ag-log-missing">Not logged</span>${button("Log", "plain", "sm")}`;
  return `<li class="ag-log">${marker(area)}<span class="ag-log-name">${label}</span>${right}${note === "" ? "" : `<span class="ag-log-note">${note}</span>`}</li>`;
}

function weekRow(area, label, value, fraction, note) {
  return `<li class="ag-week"><p class="ag-week-head">${marker(area)}<span class="ag-week-name">${label}</span><span class="ag-week-value">${value}</span></p>${bar(fraction)}<p class="ag-week-note">${note}</p></li>`;
}

function panel(f) {
  const { score, scoreChange, scorePillars, logState, streak } = f;
  const { weight, weightWeek, drinksToday, learningToday, mood } = f;
  const { runningWeek, alcoholWeek, alcoholFree, gymWeek, weightMilestone } = f;
  const weightNote = `${delta({ trend: weightWeek.trend, tone: weightWeek.tone, text: weightWeek.text })} ${weightWeek.phrase}${weight.logged ? "" : ` · ${weight.text} ${weight.unit} on ${weight.last}`}`;
  return `<aside class="ag-panel">
  <section class="ag-score" data-check="score">
    <h3 class="eyebrow">Evolution score</h3>
    <p class="ag-score-value">${String(score.total)}<span class="ag-score-of">/ ${String(score.maximum)}</span></p>
    <p class="ag-score-change">${delta({ trend: "up", tone: "positive", text: `+${String(scoreChange.points)}` })} ${scoreChange.period}</p>
    ${pillarBars(scorePillars)}
  </section>
  <section class="ag-sec">
    <div class="ag-sec-head"><h3 class="ag-h">Without an hour</h3><span class="muted">${String(logState.logged)} of ${String(logState.sections)} logged · streak ${streak.days} days</span></div>
    <ul>
      ${logRow("body", "Weight", weight.logged, `${weight.text} ${weight.unit}`, weightNote)}
      ${logRow("drinks", "Drinks", drinksToday.logged, `${drinksToday.alcohol} · water ${drinksToday.water} · coffee ${drinksToday.coffee}`)}
      ${logRow("learning", "Learning", learningToday.logged, `${learningToday.episodes} · ${learningToday.pages}`)}
      ${logRow("neutral", "Mood and energy", mood.logged, `Mood ${mood.mood} · Energy ${mood.energy}`)}
    </ul>
  </section>
  <section class="ag-sec">
    <div class="ag-sec-head"><h3 class="ag-h">This week</h3>${link("Edit goals")}</div>
    <ul class="ag-weeks">
      ${weekRow("activity", "Running", `<b>${runningWeek.km}</b> of ${runningWeek.goal}`, runningWeek.fraction, runningWeek.runs)}
      ${weekRow("drinks", "Alcohol", `<b>${alcoholWeek.drinks}</b> of ${alcoholWeek.limit} drinks`, alcoholWeek.fraction, `Alcohol-free for ${timer(alcoholFree.slots)}`)}
      ${weekRow("gym", "Gym", `<b>${gymWeek.sessions}</b> of ${gymWeek.target} sessions`, gymWeek.fraction, "")}
      ${weekRow("body", weightMilestone.title, `<b>${weightMilestone.remaining}</b> to go`, weightMilestone.fraction, weightMilestone.estimate)}
    </ul>
  </section>
</aside>`;
}

function render(f) {
  const { openPlans, donePlans, calendar } = f;
  const longRun = donePlans.find((plan) => plan.key === "longRun");
  const goals = donePlans.filter((plan) => plan.key !== "longRun");
  return `${appHeader(f)}
<div class="ag">
  <div class="ag-main">
    ${lane({ openPlans, goals, calendar })}
    ${timeline(f, longRun, calendar)}
  </div>
  ${panel(f)}
</div>`;
}

const css = `
.ag { display: grid; grid-template-columns: minmax(0, 1fr) 424px; align-items: start; gap: var(--space-8); }
.ag-main { display: flex; flex-direction: column; gap: var(--space-6); min-width: 0; }
.ag-h { font: var(--text-heading-sm); }
.ag-lane { display: flex; flex-direction: column; gap: var(--space-3); }
.ag-lane-head { display: flex; align-items: center; gap: var(--space-4); }
.ag-lane-head .lnk { margin-left: auto; }
.ag-allday {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--size-control-sm);
  padding: 0 var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-calendar-holiday);
  color: var(--color-text-secondary);
  font: var(--text-body);
}
.ag-nothing { color: var(--color-text-muted); font: var(--text-body-large); }
.ag-cards { display: flex; gap: var(--space-2); }
.ag-card { flex: 1 1 0; min-width: 0; }
.ag-card[data-state="planned"] { flex-grow: 1.7; }
.ag-card, .ag-block {
  --edge: var(--color-calendar-neutral-edge);
  --tint: var(--color-calendar-neutral-tint);
  border-left: var(--border-edge) solid var(--edge);
  border-radius: var(--radius-md);
  background: var(--tint);
}
[data-area="problem"] { --edge: var(--color-status-problem-text); }
[data-area="sleep"] { --edge: var(--color-area-sleep-edge); --tint: var(--color-area-sleep-tint); }
[data-area="activity"] { --edge: var(--color-area-activity-edge); --tint: var(--color-area-activity-tint); }
[data-area="social"] { --edge: var(--color-area-social-edge); --tint: var(--color-area-social-tint); }
[data-area="learning"] { --edge: var(--color-area-learning-edge); --tint: var(--color-area-learning-tint); }
[data-area="gym"] { --edge: var(--color-area-gym-edge); --tint: var(--color-area-gym-tint); }
.ag-card { display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-3) var(--space-4); }
.ag-card-head { display: flex; align-items: center; gap: var(--space-2); }
.ag-card-title { font: var(--text-body-large-strong); }
.ag-card-value { color: var(--color-text-secondary); font: var(--text-body); }
.ag-card-value.problem { color: var(--color-status-problem-text); }
.ag-card-note { color: var(--color-text-muted); font: var(--text-caption); padding: var(--space-2) 0 var(--space-1); }
.ag-card-acts { padding-top: var(--space-2); }
.ag-day { display: flex; flex-direction: column; }
.ag-list { display: flex; flex-direction: column; gap: var(--space-2); }
.ag-entry, .ag-gap, .ag-now { display: grid; grid-template-columns: 112px minmax(0, 1fr); align-items: start; gap: 0 var(--space-4); }
.ag-time { padding-top: var(--space-3); color: var(--color-text-muted); font: var(--text-body); text-align: right; white-space: nowrap; }
.ag-block { display: flex; flex-direction: column; justify-content: center; gap: var(--space-1); min-height: var(--size-control-display); padding: var(--space-2) var(--space-4); }
.ag-block[data-size="lg"] { min-height: 80px; justify-content: flex-start; padding-top: var(--space-3); }
.ag-block[data-size="sm"] { min-height: var(--size-control-lg); }
.ag-block-head { display: flex; align-items: center; gap: var(--space-2); }
.ag-block-title { font: var(--text-body-large-strong); }
.ag-block-when { margin-left: auto; color: var(--color-text-muted); font: var(--text-body); }
.ag-block-detail { color: var(--color-text-secondary); font: var(--text-body); }
.ag-block-detail b { color: var(--color-text-primary); font-weight: 600; }
.ag-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  margin-left: auto;
  padding: 0 var(--space-2);
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  color: var(--color-text-secondary);
  font: var(--text-caption-strong);
  line-height: var(--size-control-sm);
}
.ag-pair { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); align-items: start; gap: var(--space-2); }
.ag-block-late { margin-top: var(--space-4); }
.ag-gap-strip {
  display: flex;
  align-items: center;
  min-height: var(--size-control-sm);
  padding: 0 var(--space-4);
  border-radius: var(--radius-md);
  background: var(--surface-hatched);
  color: var(--color-text-muted);
  font: var(--text-caption);
}
.ag-now { grid-template-columns: 112px minmax(0, 1fr) auto; align-items: center; padding: var(--space-2) 0; }
.ag-now .ag-time { padding-top: 0; color: var(--color-text-primary); font: var(--text-body-strong); }
.ag-now-line { height: var(--border-focus); border-radius: var(--radius-full); background: var(--color-calendar-now); }
.ag-now-label { font: var(--text-body-strong); }
.ag-tomorrow { padding: var(--space-5) 0 var(--space-2) calc(112px + var(--space-4)); color: var(--color-text-muted); font: var(--text-label); }
.ag-entry[data-later="true"] .ag-block { background: transparent; border: var(--border-hairline) solid var(--color-hairline); border-left: var(--border-edge) solid var(--edge); }
.ag-entry[data-later="true"] .ag-block-title { font: var(--text-body-large); color: var(--color-text-secondary); }
.ag-panel {
  display: flex;
  flex-direction: column;
  border: var(--border-hairline) solid var(--color-hairline);
  border-radius: var(--radius-sheet);
  background: var(--color-surface-raised);
}
.ag-panel > section { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-6) var(--space-8); }
.ag-panel > section + section { border-top: var(--border-hairline) solid var(--color-hairline); }
.ag-score-value { font: var(--text-score-narrow); letter-spacing: -0.02em; }
.ag-score-of { margin-left: var(--space-2); color: var(--color-text-muted); font: var(--text-score-unit); letter-spacing: 0; }
.ag-score-change { margin-bottom: var(--space-3); color: var(--color-text-muted); font: var(--text-body); }
.ag-sec-head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--space-3); font: var(--text-caption); }
.ag-log { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--space-2); padding: var(--space-2) 0; border-bottom: var(--border-hairline) solid var(--color-hairline-soft); }
.ag-log:last-child { border-bottom: none; padding-bottom: 0; }
.ag-log-name { color: var(--color-text-secondary); font: var(--text-body); }
.ag-log-value { margin-left: auto; font: var(--text-body-strong); text-align: right; }
.ag-log-missing { margin-left: auto; color: var(--color-text-muted); font: var(--text-body); }
.ag-log .btn { align-self: center; }
.ag-log-note { flex-basis: 100%; color: var(--color-text-muted); font: var(--text-caption); text-align: right; }
.ag-weeks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4) var(--space-6); }
.ag-week { display: flex; flex-direction: column; gap: var(--space-2); }
.ag-week-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--space-2); font: var(--text-body); }
.ag-week-name { color: var(--color-text-secondary); }
.ag-week-value { flex-basis: 100%; color: var(--color-text-muted); }
.ag-week-value b { color: var(--color-text-primary); font: var(--text-heading-sm); }
.ag-week-note { min-height: var(--size-icon); color: var(--color-text-muted); font: var(--text-caption); }
.ag-week-note .tm-u { font: var(--text-caption); margin: 0 var(--space-1) 0 var(--space-1); }
`;

export const agenda = {
  number: 2,
  key: "agenda",
  name: "Agenda",
  idea: "The day as a line of hours; the score and what has no hour in a right panel.",
  theme: "default",
  css,
  render,
};
