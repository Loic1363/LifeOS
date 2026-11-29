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

const LOG_SECTIONS = [
  ["weight", "body", "Weight", "Weigh in", "Log weight"],
  ["drinksToday", "drinks", "Drinks", "Log your drinks", "Log drinks"],
  ["outing", "social", "Outing", "Log an outing", "Log outing"],
  ["learningToday", "learning", "Learning", "Log your learning", "Log learning"],
  ["workout", "gym", "Workout", "Log a workout", "Log workout"],
  ["mood", "neutral", "Mood and energy", "Rate your day", "Log mood"],
];

function agendaLine(calendar) {
  if (calendar.length === 0) {
    return "";
  }
  const entries = calendar.map((event) =>
    event.allDay ? event.title : `${event.start} ${event.title}`,
  );
  return `<p class="fc-agenda">${entries.join(" · ")}</p>`;
}

function nowPlan(plan, left, total) {
  return `<section class="fc-now" data-check="plans">
  <div class="fc-now-top"><span class="eyebrow">Now</span><span class="fc-steps">${String(left)} of ${String(total)} left today</span></div>
  <p class="fc-kind">${marker(plan.area)}${plan.category}</p>
  <h2 class="fc-title">${plan.title}</h2>
  <p class="fc-why"><span class="${plan.flagged ? "problem" : ""}">${plan.value}</span><span class="muted"> · ${plan.detail}</span></p>
  <div class="fc-acts">${button("Done", "primary", "lg")}${button("Another day", "plain", "lg")}${button("Postpone", "plain", "lg")}${link("Decline")}</div>
</section>`;
}

function nowLog([, area, label, title, action], logState, hint) {
  return `<section class="fc-now" data-check="plans">
  <div class="fc-now-top"><span class="eyebrow">Now</span><span class="fc-steps">${String(logState.logged)} of ${String(logState.sections)} logged today</span></div>
  <p class="fc-kind">${marker(area)}${label}</p>
  <h2 class="fc-title">${title}</h2>
  <p class="fc-why"><span class="muted">${hint}</span></p>
  <div class="fc-acts">${button(action, "primary", "lg")}${link("Skip for today")}</div>
</section>`;
}

function thenPlan(plan) {
  return `<li class="fc-row">${stateMark(plan.state)}<span class="fc-row-name">${plan.title}</span><span class="fc-row-note">${plan.value} · ${plan.detail.charAt(0).toLowerCase()}${plan.detail.slice(1)}</span>${planActions(plan)}</li>`;
}

function thenLog([, area, label, , action]) {
  return `<li class="fc-row">${stateMark("planned")}<span class="fc-row-name">${label}</span><span class="fc-row-note">Not logged</span><span class="acts">${button(action, "plain")}</span></li>`;
}

function nextRow(plan, nothingToday) {
  const lead = nothingToday ? "Nothing planned today · next" : plan.relativeDay;
  return `<li class="fc-row" data-quiet="true">${icon("calendar-minimalistic")}<span class="fc-row-name">${lead}: ${plan.title}</span><span class="fc-row-note">${nothingToday ? `${plan.day} · ` : ""}${plan.note}</span>${marker(plan.area)}</li>`;
}

function doneRow(plans) {
  if (plans.length === 0) {
    return "";
  }
  const items = plans
    .map((plan) => `<span class="fc-done-item">${stateMark("done")}${plan.title}<span class="muted">${plan.value}</span></span>`)
    .join("");
  return `<li class="fc-row fc-done">${items}</li>`;
}

function figureRow(area, label, value, note) {
  return `<li class="fc-fig">${marker(area)}<span class="fc-fig-name">${label}</span><span class="fc-fig-value">${value}</span><span class="fc-fig-note">${note}</span></li>`;
}

function render(f) {
  const { openPlans, donePlans, nextPlan, calendar, logState } = f;
  const { score, scoreChange, scorePillars, scoreHistory } = f;
  const { weight, weightWeek, sleepScore, runningWeek, alcoholFree, alcoholWeek } = f;
  const { run, runRecord, weightMilestone, streak } = f;
  const unlogged = LOG_SECTIONS.filter(([key]) => !f.isLogged(key));
  const [firstPlan, ...laterPlans] = openPlans;
  const [firstLog, ...laterLogs] = unlogged;
  const now =
    firstPlan === undefined
      ? firstLog === undefined
        ? ""
        : nowLog(firstLog, logState, "Not logged yet today")
      : nowPlan(firstPlan, openPlans.length, openPlans.length + donePlans.length);
  const laterLogRows = (firstPlan === undefined ? laterLogs : unlogged)
    .filter(([key]) => ["drinksToday", "learningToday", "mood"].includes(key))
    .map(thenLog);
  const weightValue = weight.logged
    ? `${weight.text} ${weight.unit}`
    : `${weight.text} ${weight.unit} <span class="fc-fig-when">on ${weight.last}</span>`;
  const record =
    runRecord === null
      ? ""
      : `<li class="fc-look-row">${icon("medal-ribbon")}<span><b>${runRecord.title}</b> · ${run.distance} this morning, at ${run.pace}</span></li>`;
  const sections = LOG_SECTIONS.map(
    ([key, , label]) =>
      `<span class="fc-chip">${stateMark(f.isLogged(key) ? "done" : "planned")}${label}</span>`,
  ).join("");
  return `<div class="fc-col">
${appHeader(f)}
${agendaLine(calendar)}
${now}
<section class="fc-then">
  <h3 class="eyebrow">Then</h3>
  <ul>${laterPlans.map(thenPlan).join("")}${laterLogRows.join("")}${nextRow(nextPlan, openPlans.length + donePlans.length === 0)}${doneRow(donePlans)}</ul>
</section>
<section class="fc-score" data-check="score">
  <div class="fc-score-main">
    <h3 class="eyebrow">Evolution score</h3>
    <p class="fc-score-value">${String(score.total)}<span class="fc-score-of">/ ${String(score.maximum)}</span></p>
    <p class="fc-score-change">${delta({ trend: "up", tone: "positive", text: `+${String(scoreChange.points)}` })} ${scoreChange.period}</p>
  </div>
  <div class="fc-score-side">${pillarBars(scorePillars)}</div>
  <div class="fc-score-trend">${sparkline(scoreHistory, { width: 168, height: 96 })}<span class="muted">26 weeks</span></div>
</section>
<section class="fc-figs">
  <h3 class="eyebrow">Key figures</h3>
  <ul>
    ${figureRow("body", "Weight", weightValue, `${delta({ trend: weightWeek.trend, tone: weightWeek.tone, text: weightWeek.text })} ${weightWeek.phrase}`)}
    ${figureRow("sleep", "Sleep score", sleepScore.text, `${delta({ trend: sleepScore.trend, tone: sleepScore.tone, text: sleepScore.delta })} ${sleepScore.phrase}`)}
    ${figureRow("activity", "Running", `${runningWeek.km} <span class="fc-fig-when">of ${runningWeek.goal}</span>`, `${runningWeek.runs} this week`)}
    ${figureRow("drinks", "Alcohol-free", timer(alcoholFree.slots), `${alcoholWeek.drinks} of ${alcoholWeek.limit} drinks this week`)}
  </ul>
</section>
<section class="fc-look">
  <h3 class="eyebrow">Worth a look</h3>
  <ul>
    ${record}
    <li class="fc-look-row">${icon("target")}<span><b>${weightMilestone.title}</b> · ${weightMilestone.remaining} to go, ${weightMilestone.estimate}</span><span class="fc-look-bar">${bar(weightMilestone.fraction)}</span></li>
  </ul>
</section>
<section class="fc-logged">
  <h3 class="eyebrow">Logged today · ${String(logState.logged)} of ${String(logState.sections)} · streak ${streak.days} days</h3>
  <div class="fc-chips">${sections}</div>
</section>
</div>`;
}

const css = `
[data-direction="focus"] { align-items: center; }
.fc-col { display: flex; flex-direction: column; gap: var(--space-6); width: 760px; }
.fc-agenda { margin-top: calc(var(--space-4) * -1); color: var(--color-text-muted); font: var(--text-body-large); }
.fc-now {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-8) var(--space-10) var(--space-10);
  border: var(--border-hairline) solid var(--color-hairline);
  border-radius: var(--radius-sheet);
  background: var(--color-surface-raised);
}
.fc-now-top { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: var(--space-4); }
.fc-steps { color: var(--color-text-muted); font: var(--text-body); }
.fc-kind { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text-secondary); font: var(--text-body-large); }
.fc-title { font: var(--text-hero); }
.fc-why { font: var(--text-reading); }
.fc-acts { display: flex; align-items: center; gap: var(--space-3); margin-top: var(--space-5); }
.fc-acts .lnk { margin-left: var(--space-2); font: var(--text-body-strong); }
.fc-then, .fc-figs, .fc-look, .fc-logged { display: flex; flex-direction: column; gap: var(--space-2); }
.fc-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--size-control-display);
  border-bottom: var(--border-hairline) solid var(--color-hairline);
}
.fc-row:last-child { border-bottom: none; }
.fc-row-name { font: var(--text-body-large-strong); }
.fc-row-note { flex: 1; color: var(--color-text-muted); font: var(--text-body); }
.fc-row[data-quiet="true"] { color: var(--color-text-secondary); }
.fc-row[data-quiet="true"] .fc-row-name { font: var(--text-body-large); }
.fc-done { gap: var(--space-6); }
.fc-done-item { display: inline-flex; align-items: center; gap: var(--space-2); font: var(--text-body); }
.fc-score {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-10);
  padding: var(--space-6) 0;
  border-top: var(--border-hairline) solid var(--color-hairline);
  border-bottom: var(--border-hairline) solid var(--color-hairline);
}
.fc-score-value { font: var(--text-score-narrow); letter-spacing: -0.02em; white-space: nowrap; }
.fc-score-of { margin-left: var(--space-2); color: var(--color-text-muted); font: var(--text-score-unit); letter-spacing: 0; }
.fc-score-change { margin-top: var(--space-2); color: var(--color-text-muted); font: var(--text-body); }
.fc-score-trend { display: flex; flex-direction: column; align-items: flex-end; gap: var(--space-1); font: var(--text-caption); }
.fc-fig {
  display: grid;
  grid-template-columns: var(--size-marker-sm) 148px 220px minmax(0, 1fr);
  align-items: baseline;
  gap: var(--space-3);
  min-height: var(--size-control-lg);
  padding: var(--space-2) 0;
  border-bottom: var(--border-hairline) solid var(--color-hairline);
}
.fc-fig:last-child { border-bottom: none; }
.fc-fig-name { color: var(--color-text-secondary); }
.fc-fig-value { font: var(--text-heading); }
.fc-fig-value .tm-u { font: var(--text-body-large); margin-right: var(--space-2); }
.fc-fig-when { color: var(--color-text-muted); font: var(--text-body-large); }
.fc-fig-note { color: var(--color-text-muted); text-align: right; }
.fc-look-row { display: flex; align-items: center; gap: var(--space-3); min-height: var(--size-control-lg); color: var(--color-text-secondary); }
.fc-look-row b { color: var(--color-text-primary); font-weight: 500; }
.fc-look-bar { flex: 1; max-width: 160px; margin-left: auto; }
.fc-chips { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-5); padding-top: var(--space-1); }
.fc-chip { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-text-secondary); font: var(--text-body); }
`;

export const focus = {
  number: 1,
  key: "focus",
  name: "Focus",
  idea: "One column, one thing at a time: what to do now, then the rest.",
  theme: "default",
  css,
  render,
};
