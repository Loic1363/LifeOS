import { icon } from "../icons.mjs";
import { appHeader } from "../page.mjs";
import {
  bar,
  button,
  delta,
  link,
  marker,
  stateMark,
  timer,
} from "../parts.mjs";

const tag = (area, label) => `<span class="cc-tag">${marker(area)}${label}</span>`;

function figure(area, label, value, note) {
  return `<div class="cc-kpi"><p class="cc-kpi-label">${marker(area)}${label}</p><p class="cc-kpi-value">${value}</p><p class="cc-kpi-note">${note}</p></div>`;
}

function strip(f) {
  const { score, scoreChange, scorePillars } = f;
  const { weight, weightWeek, sleepScore, runningWeek, alcoholFree, alcoholWeek } = f;
  const pillars = scorePillars
    .map(
      (pillar) =>
        `<span class="cc-pillar"><span>${pillar.label} <b>${pillar.points}</b> / ${pillar.maximum}</span>${bar(pillar.points / pillar.maximum)}</span>`,
    )
    .join("");
  const weighed = weight.logged ? "" : ` · on ${weight.last}`;
  return `<section class="cc-strip">
  <div class="cc-score" data-check="score">
    <div>
      <p class="cc-kpi-label">Evolution score</p>
      <p class="cc-score-value">${String(score.total)}<span class="cc-score-of">/ ${String(score.maximum)}</span></p>
      <p class="cc-kpi-note">${delta({ trend: "up", tone: "positive", text: `+${String(scoreChange.points)}` })} ${scoreChange.period}</p>
    </div>
    <div class="cc-pillars">${pillars}</div>
  </div>
  ${figure("body", "Weight", `${weight.text}<span class="cc-unit"> ${weight.unit}</span>`, `${delta({ trend: weightWeek.trend, tone: weightWeek.tone, text: weightWeek.text })} ${weightWeek.phrase}${weighed}`)}
  ${figure("sleep", "Sleep score", sleepScore.text, `${delta({ trend: sleepScore.trend, tone: sleepScore.tone, text: sleepScore.delta })} ${sleepScore.phrase}`)}
  ${figure("activity", "Running this week", `${runningWeek.km}<span class="cc-unit"> of ${runningWeek.goal}</span>`, runningWeek.runs)}
  ${figure("drinks", "Alcohol-free", timer(alcoholFree.slots), `${alcoholWeek.drinks} of ${alcoholWeek.limit} drinks this week`)}
</section>`;
}

function alert(recovery, heartResting) {
  if (recovery === null) {
    return "";
  }
  return `<p class="cc-alert">${icon("danger-circle")}<span>Short night: ${recovery.sleep}, and your ${recovery.heart} (${heartResting.text} ${heartResting.unit}).</span><span class="cc-alert-links">${link("Sleep")}${link("Heart")}</span></p>`;
}

function column(title, tone, cards, check = "") {
  return `<section class="cc-col"${check}>
  <h2 class="cc-col-head"><span class="cc-dot" data-tone="${tone}"></span>${title}<span class="cc-count">${String(cards.length)}</span></h2>
  ${cards.join("")}
</section>`;
}

function todoCard(plan) {
  return `<article class="cc-card">
  <p class="cc-card-head"><span class="cc-card-title">${plan.title}</span>${tag(plan.area, plan.category)}</p>
  <p class="cc-card-line"><span class="${plan.flagged ? "problem" : ""}">${plan.value}</span> · ${plan.detail.charAt(0).toLowerCase()}${plan.detail.slice(1)}</p>
  <p class="cc-card-foot">${button("Done", "primary")}${button("Another day")}${button("Postpone")}${link("Decline")}</p>
</article>`;
}

function logCard(f) {
  const { logState } = f;
  const rows = [
    ["body", "Weight", ""],
    ["drinks", "Drinks", ""],
    ["neutral", "Mood and energy", ""],
  ]
    .map(
      ([area, label, hint]) =>
        `<li>${marker(area)}<span class="cc-log-name">${label}</span><span class="cc-log-hint">${hint}</span>${button("Log", "plain", "sm")}</li>`,
    )
    .join("");
  return `<article class="cc-card">
  <p class="cc-card-head"><span class="cc-card-title">Log the day</span><span class="cc-tag">${String(logState.logged)} of ${String(logState.sections)}</span></p>
  <ul class="cc-log">${rows}</ul>
</article>`;
}

function progressCard({ title, area, label, value, fraction, note, action = "" }) {
  return `<article class="cc-card">
  <p class="cc-card-head"><span class="cc-card-title">${title}</span>${tag(area, label)}</p>
  <p class="cc-card-line"><b>${value}</b></p>
  ${bar(fraction)}
  <p class="cc-card-foot cc-card-foot-quiet"><span>${note}</span>${action}</p>
</article>`;
}

function doneCard({ title, area, label, line, chip = "" }) {
  return `<article class="cc-card cc-card-done">
  <p class="cc-card-head">${stateMark("done")}<span class="cc-card-title">${title}</span>${chip}${tag(area, label)}</p>
  <p class="cc-card-line">${line}</p>
</article>`;
}

function loggedCard(f, learningToday) {
  const { drinksToday, outing, workout, mood, logState } = f;
  const rows = [
    ["drinks", "Drinks", `${drinksToday.alcohol} · water ${drinksToday.water} · coffee ${drinksToday.coffee}`],
    ["social", "Outing", `${outing.title}, ${outing.from} to ${outing.to}, with ${outing.people}`],
    ["gym", "Workout", `${workout.title}, ${workout.start}, ${workout.sets}, ${workout.duration}`],
    ["learning", "Learning", `${learningToday.episodes} · ${learningToday.pages}`],
    ["neutral", "Mood and energy", `Mood ${mood.mood} · Energy ${mood.energy}`],
  ]
    .map(([area, label, value]) => `<li>${marker(area)}<span class="cc-log-name">${label}</span><span class="cc-log-value">${value}</span></li>`)
    .join("");
  return `<article class="cc-card cc-card-done">
  <p class="cc-card-head">${stateMark("done")}<span class="cc-card-title">Logged today</span><span class="cc-tag">${String(logState.logged)} of ${String(logState.sections)}</span></p>
  <ul class="cc-log">${rows}</ul>
</article>`;
}

function board(f) {
  const { openPlans, donePlans, nextPlan, weightMilestone, gymWeek, streak, run, runRecord, learningToday } = f;
  const busy = openPlans.length > 0;
  const next = `<p class="cc-ghost">${icon("calendar-minimalistic")}${busy ? "" : "Nothing planned today · "}${nextPlan.relativeDay}: ${nextPlan.title}, ${nextPlan.note}</p>`;
  const todo = busy ? openPlans.map(todoCard) : [logCard(f)];
  const milestone = progressCard({
    title: weightMilestone.title,
    area: "body",
    label: "Body",
    value: `${weightMilestone.remaining} to go`,
    fraction: weightMilestone.fraction,
    note: weightMilestone.estimate,
  });
  const streakCard = progressCard({
    title: "Logging streak",
    area: "neutral",
    label: "Day",
    value: `${streak.days} days`,
    fraction: streak.fraction,
    note: `Longest: ${streak.longest}`,
  });
  const gymOpen = gymWeek.fraction < 1;
  const gymCard = gymOpen
    ? progressCard({
        title: "Gym this week",
        area: "gym",
        label: "Gym",
        value: `${gymWeek.sessions} of ${gymWeek.target} sessions`,
        fraction: gymWeek.fraction,
        note: "Week ends today",
        action: button("Start a routine", "plain", "sm"),
      })
    : doneCard({
        title: "Gym this week",
        area: "gym",
        label: "Gym",
        line: `${gymWeek.sessions} of ${gymWeek.target} sessions`,
      });
  const goalsOpen = busy
    ? []
    : [
        progressCard({
          title: "Weekly reading",
          area: "learning",
          label: "Reading",
          value: learningToday.weekPages,
          fraction: 0.7,
          note: "Due tomorrow",
        }),
        progressCard({
          title: "Weekly episodes",
          area: "learning",
          label: "Series",
          value: learningToday.weekEpisodes,
          fraction: 0.8,
          note: "Due tomorrow",
        }),
      ];
  const plansDone = donePlans.map((plan) =>
    plan.key === "longRun"
      ? doneCard({
          title: plan.title,
          area: plan.area,
          label: plan.category,
          line: `${run.distance} · ${run.pace} · ${run.from} to ${run.to}`,
          chip: `<span class="cc-chip">${icon("medal-ribbon", "sm")}${runRecord.title}</span>`,
        })
      : doneCard({
          title: plan.title,
          area: plan.area,
          label: plan.category,
          line: `${plan.value} · ${plan.percent}`,
        }),
  );
  const done = [...plansDone, ...(gymOpen ? [] : [gymCard]), ...(busy ? [loggedCard(f, learningToday)] : [])];
  const progress = [milestone, ...(gymOpen ? [gymCard] : []), ...goalsOpen, streakCard];
  return `<div class="cc-board">
  ${column("To do", "todo", todo, ' data-check="plans"').replace("</section>", `${next}</section>`)}
  ${column("In progress", "progress", progress)}
  ${column("Done", "done", done)}
</div>`;
}

function render(f) {
  const { calendar, recovery, heartResting } = f;
  const agenda = calendar
    .map((event) => (event.allDay ? event.title : `${event.start} ${event.title}`))
    .join(" · ");
  return `${appHeader(f)}
${agenda === "" ? "" : `<p class="cc-agenda">${agenda}</p>`}
${strip(f)}
${alert(recovery, heartResting)}
${board(f)}`;
}

const css = `
.cc-agenda { margin-top: calc(var(--space-2) * -1); color: var(--color-text-muted); font: var(--text-body-large); }
.cc-strip {
  display: grid;
  grid-template-columns: minmax(0, 2.1fr) repeat(4, minmax(0, 1fr));
  border: var(--border-hairline) solid var(--color-hairline);
  border-radius: var(--radius-sheet);
  background: var(--color-surface-raised);
}
.cc-score, .cc-kpi { display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-5) var(--space-6); }
.cc-kpi { border-left: var(--border-hairline) solid var(--color-hairline); }
.cc-score { flex-direction: row; align-items: center; gap: var(--space-10); }
.cc-kpi-label { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text-secondary); font: var(--text-body-large); }
.cc-kpi-value { font: var(--text-figure); white-space: nowrap; }
.cc-kpi-value .tm-u { margin-right: var(--space-2); }
.cc-unit { color: var(--color-text-muted); font: var(--text-reading); }
.cc-kpi-note { color: var(--color-text-muted); font: var(--text-body); white-space: nowrap; }
.cc-score-value { font: var(--text-hero); letter-spacing: -0.02em; white-space: nowrap; }
.cc-score-of { margin-left: var(--space-2); color: var(--color-text-muted); font: var(--text-score-unit); letter-spacing: 0; }
.cc-pillars { display: flex; flex: 1; flex-direction: column; gap: var(--space-2); min-width: 0; }
.cc-pillar { display: flex; flex-direction: column; gap: var(--space-1); color: var(--color-text-muted); font: var(--text-caption); }
.cc-pillar b { color: var(--color-text-primary); font-weight: 500; }
.cc-alert {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--size-control-lg);
  padding: var(--space-2) var(--space-5);
  border-radius: var(--radius-lg);
  background: var(--color-status-problem-surface);
  color: var(--color-status-problem-text);
  font: var(--text-body-large);
}
.cc-alert-links { display: inline-flex; gap: var(--space-4); margin-left: auto; }
.cc-alert-links .lnk { color: inherit; font: var(--text-body-strong); }
.cc-board { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; gap: var(--space-4); }
.cc-col { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-xl); background: var(--color-surface-hover); }
.cc-col-head { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-1) var(--space-2) var(--space-2); font: var(--text-title); }
.cc-dot { width: var(--size-status-dot); height: var(--size-status-dot); border-radius: var(--radius-full); background: var(--color-text-primary); }
.cc-dot[data-tone="progress"] { background: var(--color-status-warning-text); }
.cc-dot[data-tone="done"] { background: var(--color-status-ok-text); }
.cc-count { color: var(--color-text-muted); font: var(--text-body); }
.cc-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border: var(--border-hairline) solid var(--color-hairline);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
}
.cc-card-head { display: flex; align-items: center; gap: var(--space-2); }
.cc-card-title { font: var(--text-body-large-strong); }
.cc-tag { display: inline-flex; align-items: center; gap: var(--space-2); margin-left: auto; color: var(--color-text-muted); font: var(--text-caption); }
.cc-card-line { color: var(--color-text-secondary); font: var(--text-body); }
.cc-card-line b { color: var(--color-text-primary); font: var(--text-heading-sm); }
.cc-card-foot { display: flex; align-items: center; gap: var(--space-2); padding-top: var(--space-2); }
.cc-card-foot .lnk { margin-left: var(--space-2); }
.cc-card-foot-quiet { justify-content: space-between; padding-top: 0; color: var(--color-text-muted); font: var(--text-caption); }
.cc-card-done { gap: var(--space-1); padding: var(--space-3) var(--space-4); }
.cc-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 0 var(--space-2);
  border-radius: var(--radius-full);
  background: var(--color-surface-hover);
  color: var(--color-text-secondary);
  font: var(--text-caption-strong);
  line-height: var(--size-mark);
}
.cc-log { display: flex; flex-direction: column; }
.cc-log li { display: flex; align-items: center; gap: var(--space-2); min-height: var(--size-control); border-top: var(--border-hairline) solid var(--color-hairline-soft); font: var(--text-body); }
.cc-log li:first-child { border-top: none; }
.cc-log-name { color: var(--color-text-secondary); }
.cc-log-value { margin-left: auto; text-align: right; }
.cc-log-hint { margin-left: auto; color: var(--color-text-muted); }
.cc-log .btn { margin-left: var(--space-2); }
.cc-ghost {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--size-control-lg);
  padding: 0 var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--surface-hatched);
  color: var(--color-text-muted);
  font: var(--text-body);
}
`;

export const commandCenter = {
  number: 6,
  key: "command-center",
  name: "Command center",
  idea: "A strip with the score and four key figures, then a board: to do, in progress, done.",
  theme: "default",
  css,
  render,
};
