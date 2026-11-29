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
  sparkline,
  stateMark,
  timer,
} from "../parts.mjs";

const OPEN = icon("arrow-right-up");
const EDIT = icon("pen");

function tile({ span, rows = 1, area, label, opens, body, check = "" }) {
  return `<section class="bn-tile" data-area="${area}" style="grid-column: span ${String(span)}; grid-row: span ${String(rows)}"${check}>
  <h2 class="bn-head">${area === "plain" ? "" : marker(area)}<span>${label}</span><span class="bn-opens">${opens}</span></h2>
  ${body}
</section>`;
}

const meter = (text, fraction) =>
  `<div class="bn-meter"><p>${text}</p>${bar(fraction)}</div>`;

function scoreTile(f) {
  const { score, scoreChange, scorePillars, scoreHistory } = f;
  return tile({
    span: 5,
    rows: 2,
    area: "plain",
    label: "Evolution score",
    opens: "",
    check: ' data-check="score"',
    body: `<div class="bn-score">
  <div>
    <p class="bn-score-value">${String(score.total)}<span class="bn-score-of">/ ${String(score.maximum)}</span></p>
    <p class="bn-note">${delta({ trend: "up", tone: "positive", text: `+${String(scoreChange.points)}` })} ${scoreChange.period}</p>
  </div>
  <div class="bn-trend">${sparkline(scoreHistory, { width: 300, height: 112 })}</div>
</div>
${pillarBars(scorePillars, { withParts: true })}`,
  });
}

function plansTile(f) {
  const { openPlans, donePlans, nextPlan } = f;
  const open = openPlans
    .map(
      (plan) => `<li class="bn-plan">
  <p class="bn-plan-head">${stateMark(plan.state)}<span class="bn-plan-title">${plan.title}</span><span class="bn-plan-value${plan.flagged ? " problem" : ""}">${plan.flagged ? plan.value : plan.detail}</span></p>
  <p class="bn-plan-acts">${planActions(plan)}</p>
</li>`,
    )
    .join("");
  const done = donePlans
    .map(
      (plan) =>
        `<li class="bn-done">${stateMark("done")}<span class="bn-plan-title">${plan.title}</span><span class="bn-plan-value">${plan.value}</span></li>`,
    )
    .join("");
  return tile({
    span: 4,
    rows: 2,
    area: "plain",
    label: `Today's plans · ${String(openPlans.length)} of ${String(openPlans.length + donePlans.length)} left`,
    opens: link("All plans"),
    check: ' data-check="plans"',
    body: `<ul class="bn-plans">${open}${done}</ul>
<p class="bn-next">${icon("calendar-minimalistic")}${nextPlan.relativeDay}: ${nextPlan.title}, ${nextPlan.note}</p>`,
  });
}

function logTile(f) {
  const { nextPlan, logState, streak } = f;
  const sections = [
    ["body", "Weight"],
    ["drinks", "Drinks"],
    ["social", "Outing"],
    ["learning", "Learning"],
    ["gym", "Workout"],
    ["neutral", "Mood and energy"],
  ];
  return tile({
    span: 4,
    rows: 2,
    area: "plain",
    label: `Log the day · ${String(logState.logged)} of ${String(logState.sections)} · streak ${streak.days} days`,
    opens: "",
    check: ' data-check="plans"',
    body: `<ul class="bn-logs">${sections
      .map(([area, label]) => `<li><button type="button" class="bn-log">${marker(area)}<span>${label}</span><span class="bn-log-state">Not logged</span>${icon("add")}</button></li>`)
      .join("")}</ul>
<p class="bn-next">${icon("calendar-minimalistic")}Nothing planned today · next: ${nextPlan.title}, ${nextPlan.relativeDay.toLowerCase()}, ${nextPlan.note}</p>`,
  });
}

function drinksTile(f) {
  const { alcoholFree, alcoholWeek, drinksToday } = f;
  const today = drinksToday.logged
    ? `<p class="bn-note">${drinksToday.alcohol} today · water ${drinksToday.water} · coffee ${drinksToday.coffee}</p>`
    : "";
  return tile({
    span: 3,
    area: "drinks",
    label: "Alcohol-free for",
    opens: EDIT,
    body: `<p class="bn-timer">${timer(alcoholFree.slots)}</p>
${meter(`<b>${alcoholWeek.drinks}</b> of ${alcoholWeek.limit} drinks this week`, alcoholWeek.fraction)}
${today}`,
  });
}

function bodyTile(f) {
  const { weight, weightWeek, weightMilestone } = f;
  const when = weight.logged ? "" : `<span class="bn-unit"> on ${weight.last}</span>`;
  return tile({
    span: 3,
    area: "body",
    label: "Weight",
    opens: EDIT,
    body: `<p class="bn-figure">${weight.text}<span class="bn-unit"> ${weight.unit}</span>${when}</p>
<p class="bn-note">${delta({ trend: weightWeek.trend, tone: weightWeek.tone, text: weightWeek.text })} ${weightWeek.phrase}</p>
${meter(`${weightMilestone.title}: <b>${weightMilestone.remaining}</b> to go, ${weightMilestone.estimate}`, weightMilestone.fraction)}`,
  });
}

function sleepTile(f, span) {
  const { sleepScore, sleepNight } = f;
  return tile({
    span,
    area: "sleep",
    label: "Sleep score",
    opens: OPEN,
    body: `<p class="bn-figure">${sleepScore.text}</p>
<p class="bn-note">${delta({ trend: sleepScore.trend, tone: sleepScore.tone, text: sleepScore.delta })} ${sleepScore.phrase}</p>
<p class="bn-note bn-foot">${sleepNight.duration} · ${sleepNight.from} to ${sleepNight.to}</p>`,
  });
}

function activityTile(f, span) {
  const { run, runRecord, steps, runningWeek } = f;
  const lead =
    run === null
      ? `<p class="bn-figure">${steps.text}<span class="bn-unit"> steps</span></p><p class="bn-note">${steps.phrase}</p>`
      : `<p class="bn-figure">${run.distance}<span class="bn-chip">${icon("medal-ribbon", "sm")}${runRecord.title}</span></p><p class="bn-note">${run.pace} · ${run.from} to ${run.to} · ${steps.text} steps</p>`;
  return tile({
    span,
    area: "activity",
    label: run === null ? "Activity" : "Run",
    opens: OPEN,
    body: `${lead}
${meter(`<b>${runningWeek.km}</b> of ${runningWeek.goal} this week · ${runningWeek.runs}`, runningWeek.fraction)}`,
  });
}

function gymTile(f, span) {
  const { workout, gymWeek } = f;
  const lead = workout.logged
    ? `<p class="bn-figure bn-figure-text">${workout.title}</p><p class="bn-note">${workout.start} · ${workout.sets} · ${workout.duration}</p>`
    : `<p class="bn-figure bn-figure-text">No workout</p>`;
  return tile({
    span,
    area: "gym",
    label: "Gym",
    opens: EDIT,
    body: `${lead}
${meter(`<b>${gymWeek.sessions}</b> of ${gymWeek.target} sessions this week`, gymWeek.fraction)}`,
  });
}

function heartTile(f, span) {
  const { heartResting, heartRange } = f;
  return tile({
    span,
    area: "heart",
    label: "Resting heart rate",
    opens: OPEN,
    body: `<p class="bn-figure bn-figure-sm">${heartResting.text}<span class="bn-unit"> ${heartResting.unit}</span></p>
<p class="bn-note">${heartRange.low} to ${heartRange.high} ${heartRange.unit} today</p>`,
  });
}

function smallTiles(f) {
  const { outing, learningToday, mood, calendar, logState, streak } = f;
  const events = calendar
    .map((event) => (event.allDay ? event.title : `${event.start} ${event.title}`))
    .join(" · ");
  return [
    tile({
      span: 3,
      area: "social",
      label: "Social",
      opens: EDIT,
      body: `<p class="bn-figure bn-figure-text">${outing.title}</p><p class="bn-note">${outing.from} to ${outing.to} · with ${outing.people}</p>`,
    }),
    tile({
      span: 3,
      area: "learning",
      label: "Learning",
      opens: EDIT,
      body: `<p class="bn-figure bn-figure-text">${learningToday.episodes}</p><p class="bn-note">${learningToday.pages}</p>`,
    }),
    heartTile(f, 2),
    tile({
      span: 2,
      area: "neutral",
      label: "Mood and energy",
      opens: EDIT,
      body: `<p class="bn-figure bn-figure-sm">${mood.mood}<span class="bn-unit"> mood</span></p><p class="bn-note">Energy ${mood.energy}</p>`,
    }),
    tile({
      span: 2,
      area: "plain",
      label: "Day",
      opens: "",
      body: `<p class="bn-note bn-day">${events}</p><p class="bn-note bn-foot">${stateMark("done")}${String(logState.logged)} of ${String(logState.sections)} logged · streak ${streak.days} days</p>`,
    }),
  ];
}

function render(f) {
  const busy = f.isLogged("mood");
  const tiles = busy
    ? [
        scoreTile(f),
        plansTile(f),
        drinksTile(f),
        bodyTile(f),
        sleepTile(f, 4),
        activityTile(f, 4),
        gymTile(f, 4),
        ...smallTiles(f),
      ]
    : [
        scoreTile(f),
        logTile(f),
        drinksTile(f),
        bodyTile(f),
        sleepTile(f, 3),
        activityTile(f, 3),
        heartTile(f, 3),
        gymTile(f, 3),
      ];
  return `${appHeader(f)}
<div class="bn">${tiles.join("")}</div>`;
}

const css = `
.bn { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-flow: row dense; gap: var(--space-4); }
.bn-tile {
  --tint: var(--color-surface-raised);
  --line: var(--color-hairline);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  padding: var(--space-5) var(--space-6) var(--space-6);
  border: var(--border-hairline) solid var(--line);
  border-radius: 20px;
  background: var(--tint);
}
.bn-tile[data-area="body"] { --tint: var(--color-area-body-tint); --line: var(--color-area-body-tint-line); }
.bn-tile[data-area="sleep"] { --tint: var(--color-area-sleep-tint); --line: var(--color-area-sleep-tint-line); }
.bn-tile[data-area="activity"] { --tint: var(--color-area-activity-tint); --line: var(--color-area-activity-tint-line); }
.bn-tile[data-area="heart"] { --tint: var(--color-area-heart-tint); --line: var(--color-area-heart-tint-line); }
.bn-tile[data-area="drinks"] { --tint: var(--color-area-drinks-tint); --line: var(--color-area-drinks-tint-line); }
.bn-tile[data-area="social"] { --tint: var(--color-area-social-tint); --line: var(--color-area-social-tint-line); }
.bn-tile[data-area="learning"] { --tint: var(--color-area-learning-tint); --line: var(--color-area-learning-tint-line); }
.bn-tile[data-area="gym"] { --tint: var(--color-area-gym-tint); --line: var(--color-area-gym-tint-line); }
.bn-tile[data-area="neutral"] { --tint: var(--color-card-neutral-tint); --line: var(--color-calendar-neutral-tint-line); }
.bn-head { display: flex; align-items: center; gap: var(--space-2); margin-bottom: var(--space-3); color: var(--color-text-secondary); font: var(--text-body-large); }
.bn-opens { display: inline-flex; margin-left: auto; color: var(--color-text-muted); }
.bn-figure { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 var(--space-1); font: var(--text-hero); letter-spacing: -0.01em; }
.bn-figure-sm { font: var(--text-figure); }
.bn-figure-text { font: var(--text-heading); letter-spacing: 0; }
.bn-unit { color: var(--color-text-muted); font: var(--text-reading); letter-spacing: 0; }
.bn-note { color: var(--color-text-secondary); font: var(--text-body); }
.bn-foot { display: flex; align-items: center; gap: var(--space-2); margin-top: auto; padding-top: var(--space-3); color: var(--color-text-muted); }
.bn-day { color: var(--color-text-primary); font: var(--text-body-large); }
.bn-meter { display: flex; flex-direction: column; gap: var(--space-2); margin-top: auto; padding-top: var(--space-4); color: var(--color-text-secondary); font: var(--text-body); }
.bn-meter b { color: var(--color-text-primary); font-weight: 600; }
.bn-meter .bar { background: var(--line); }
.bn-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  align-self: center;
  margin-left: var(--space-3);
  padding: 0 var(--space-2);
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  color: var(--color-text-secondary);
  font: var(--text-caption-strong);
  letter-spacing: 0;
  line-height: var(--size-control-sm);
}
.bn-timer { font: var(--text-timer); letter-spacing: -0.01em; white-space: nowrap; }
.bn-timer .tm-u { margin-right: var(--space-2); }
.bn-score { display: flex; align-items: center; justify-content: space-between; gap: var(--space-8); flex: 1; padding-bottom: var(--space-6); }
.bn-timer + .bn-meter { margin-top: var(--space-3); }
.bn-score-value { font: var(--text-score-narrow); letter-spacing: -0.02em; white-space: nowrap; }
.bn-score-of { margin-left: var(--space-2); color: var(--color-text-muted); font: var(--text-score-unit); letter-spacing: 0; }
.bn-trend { flex: none; }
.bn-plans { display: flex; flex-direction: column; }
.bn-plan { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-3) 0; border-bottom: var(--border-hairline) solid var(--color-hairline); }
.bn-plan:first-child { padding-top: 0; }
.bn-plan-head, .bn-done { display: flex; align-items: center; gap: var(--space-2); }
.bn-plan-title { font: var(--text-body-large-strong); }
.bn-plan-value { margin-left: auto; color: var(--color-text-muted); font: var(--text-body); }
.bn-plan-value.problem { color: var(--color-status-problem-text); }
.bn-plan-acts { padding-left: var(--space-6); }
.bn-done { min-height: var(--size-control); }
.bn-done .bn-plan-title { font: var(--text-body-large); color: var(--color-text-secondary); }
.bn-next { display: flex; align-items: center; gap: var(--space-2); margin-top: auto; padding-top: var(--space-3); color: var(--color-text-muted); font: var(--text-body); }
.bn-logs { display: flex; flex-direction: column; gap: var(--space-2); }
.bn-log-state { margin-left: auto; color: var(--color-text-muted); font: var(--text-body); }
.bn-log {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  height: 44px;
  padding: 0 var(--space-4);
  border: var(--border-hairline) solid var(--color-border-control);
  border-radius: var(--radius-xl);
  background: var(--color-surface-raised);
  color: var(--color-text-primary);
  font: var(--text-body-large-strong);
}
.bn-log .ic { color: var(--color-text-muted); }
`;

export const bento = {
  number: 4,
  key: "bento",
  name: "Bento",
  idea: "A strict grid of tiles where each area appears once, sized by its importance.",
  theme: "default",
  css,
  render,
};
