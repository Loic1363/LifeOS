import { icon } from "../icons.mjs";
import { appHeader } from "../page.mjs";
import {
  bar,
  button,
  delta,
  link,
  marker,
  planActions,
  sparkline,
  stateMark,
  timer,
} from "../parts.mjs";

const AREA_LABELS = {
  body: "Body",
  sleep: "Sleep",
  activity: "Activity",
  drinks: "Drinks",
  social: "Social",
  learning: "Learning",
  gym: "Gym",
  home: "Home",
  neutral: "Day",
};

const NO_ROWS = { watch: [], done: [] };

const chip = (text, tone = "neutral") =>
  `<span class="tl-chip" data-tone="${tone}">${text}</span>`;

const OPEN = `<span class="tl-open">${icon("alt-arrow-right")}</span>`;
const EDIT = `<span class="tl-open">${icon("pen")}</span>`;
const WATCH = `<span class="st" data-state="watch">${icon("clock-circle")}</span>`;

const lowerFirst = (text) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

function row({ mark, name, area, value, tag = "", note = "", end }) {
  return `<li class="tl-row">
  ${mark}<span class="tl-name">${name}</span>
  <span class="tl-area" data-area="${area}">${marker(area)}${AREA_LABELS[area]}</span>
  <span class="tl-value">${value}${tag}</span>
  <span class="tl-note">${note}</span>
  <span class="tl-end">${end}</span>
</li>`;
}

function group({ key, title, mark, rows, footer = "", check = "" }) {
  return `<section class="tl-group" data-group="${key}"${check}>
  <h2 class="tl-head">${mark}<span>${title}</span><span class="tl-count">${String(rows.length)}</span></h2>
  <ul>${rows.join("")}${footer}</ul>
</section>`;
}

function openPlanRow(plan, leading) {
  return row({
    mark: stateMark(plan.state),
    name: plan.title,
    area: plan.area,
    value: plan.flagged ? `<span class="problem">${plan.value}</span>` : plan.value,
    tag: plan.flagged ? chip("Overdue", "problem") : "",
    note: plan.detail,
    end: planActions(plan, leading),
  });
}

function logRow(area, name, leading, note = "") {
  return row({
    mark: stateMark("planned"),
    name,
    area,
    value: '<span class="muted">Not logged</span>',
    note,
    end: `<span class="acts">${button("Log", leading)}</span>`,
  });
}

function toDo(f, lastWeight, leading) {
  const { openPlans, nextPlan } = f;
  const rows = openPlans.map((plan) => openPlanRow(plan, leading));
  if (!f.isLogged("weight")) {
    rows.push(logRow("body", "Weight", leading, lastWeight));
  }
  if (!f.isLogged("drinksToday")) {
    rows.push(logRow("drinks", "Drinks", leading));
  }
  if (!f.isLogged("mood")) {
    rows.push(logRow("neutral", "Mood and energy", leading));
  }
  const nothingToday = openPlans.length === 0;
  const name = nothingToday ? "Nothing planned today" : `Next: ${nextPlan.title}`;
  const when = `${nextPlan.relativeDay}, ${lowerFirst(nextPlan.note)}`;
  const value = nothingToday ? `Next: ${nextPlan.title}, ${lowerFirst(when)}` : when;
  const footer = `<li class="tl-row tl-next">${icon("calendar-minimalistic")}<span class="tl-name">${name}</span><span class="tl-area" data-area="${nextPlan.area}">${marker(nextPlan.area)}${AREA_LABELS[nextPlan.area]}</span><span class="tl-value">${value}</span><span class="tl-note">${nextPlan.day}</span><span class="tl-end">${link("All plans")}</span></li>`;
  return group({
    key: "todo",
    title: "To do today",
    mark: stateMark("planned"),
    rows,
    footer,
    check: ' data-check="plans"',
  });
}

function keyFigureRows(f) {
  const { sleepScore, sleepNight, runningWeek, alcoholFree, alcoholWeek } = f;
  const sleepGood = sleepScore.tone === "positive";
  const sleep = row({
    mark: sleepGood ? stateMark("done") : WATCH,
    name: "Sleep score",
    area: "sleep",
    value: sleepScore.text,
    tag: chip(
      `${sleepScore.delta} ${sleepGood ? "above" : "below"} your 7-day average`,
      sleepGood ? "ok" : "problem",
    ),
    note: `${sleepNight.duration}, ${sleepNight.from} to ${sleepNight.to}`,
    end: OPEN,
  });
  const running = row({
    mark: runningWeek.reached ? stateMark("done") : WATCH,
    name: "Running this week",
    area: "activity",
    value: `${runningWeek.km} of ${runningWeek.goal}`,
    tag: runningWeek.reached
      ? chip("Goal reached", "ok")
      : `<span class="tl-bar">${bar(runningWeek.fraction)}</span>`,
    note: runningWeek.runs,
    end: OPEN,
  });
  const alcohol = row({
    mark: WATCH,
    name: "Alcohol-free",
    area: "drinks",
    value: timer(alcoholFree.slots),
    note: `${alcoholWeek.drinks} of ${alcoholWeek.limit} drinks this week`,
    end: OPEN,
  });
  return {
    watch: [
      ...(sleepGood ? [] : [sleep]),
      ...(runningWeek.reached ? [] : [running]),
      alcohol,
    ],
    done: [
      ...(sleepGood ? [sleep] : []),
      ...(runningWeek.reached ? [running] : []),
    ],
  };
}

function goalFigureRows(f) {
  const { gymWeek, weightMilestone } = f;
  const gymReached = gymWeek.fraction >= 1;
  const gym = row({
    mark: gymReached ? stateMark("done") : WATCH,
    name: "Gym this week",
    area: "gym",
    value: `${gymWeek.sessions} of ${gymWeek.target} sessions`,
    tag: gymReached ? chip("Goal reached", "ok") : chip("Week ends today", "warning"),
    note: gymReached ? "" : "1 session short",
    end: OPEN,
  });
  const milestone = row({
    mark: WATCH,
    name: weightMilestone.title,
    area: "body",
    value: `${weightMilestone.remaining} to go`,
    tag: `<span class="tl-bar">${bar(weightMilestone.fraction)}</span>`,
    note: weightMilestone.estimate,
    end: OPEN,
  });
  return {
    watch: [...(gymReached ? [] : [gym]), milestone],
    done: gymReached ? [gym] : [],
  };
}

function goalRows(f, donePlans) {
  const { learningToday } = f;
  if (donePlans.length === 0) {
    return {
      watch: [
        row({
          mark: WATCH,
          name: "Weekly reading",
          area: "learning",
          value: learningToday.weekPages,
          tag: `<span class="tl-bar">${bar(0.7)}</span>`,
          note: "Due tomorrow",
          end: OPEN,
        }),
        row({
          mark: WATCH,
          name: "Weekly episodes",
          area: "learning",
          value: learningToday.weekEpisodes,
          tag: `<span class="tl-bar">${bar(0.8)}</span>`,
          note: "Due tomorrow",
          end: OPEN,
        }),
      ],
      done: [],
    };
  }
  const today = { episodes: learningToday.episodes, reading: learningToday.pages };
  return {
    watch: [],
    done: donePlans
      .filter((plan) => plan.key !== "longRun")
      .map((plan) =>
        row({
          mark: stateMark("done"),
          name: plan.title,
          area: plan.area,
          value: plan.value,
          tag: chip(plan.percent, "ok"),
          note: `${today[plan.key]} today`,
          end: planActions(plan),
        }),
      ),
  };
}

function runRows(f, donePlans) {
  const { run, runRecord } = f;
  const longRun = donePlans.find((plan) => plan.key === "longRun");
  if (longRun === undefined) {
    return [];
  }
  return [
    row({
      mark: stateMark("done"),
      name: longRun.title,
      area: longRun.area,
      value: `${run.distance} · ${run.pace}`,
      tag: chip(runRecord.title, "ok"),
      note: `${run.from} to ${run.to} · plan of ${longRun.value}`,
      end: planActions(longRun),
    }),
  ];
}

function weightRows(f, weight, weightWeek) {
  if (!f.isLogged("weight")) {
    return [];
  }
  return [
    row({
      mark: stateMark("done"),
      name: "Weight",
      area: "body",
      value: `${weight.text} ${weight.unit}`,
      note: `${delta({ trend: weightWeek.trend, tone: weightWeek.tone, text: weightWeek.text })} ${weightWeek.phrase}`,
      end: EDIT,
    }),
  ];
}

function loggedRows(f) {
  const { drinksToday, outing, workout, mood } = f;
  const rows = [];
  if (f.isLogged("drinksToday")) {
    rows.push(
      row({
        mark: stateMark("done"),
        name: "Drinks",
        area: "drinks",
        value: drinksToday.alcohol,
        note: `water ${drinksToday.water} · coffee ${drinksToday.coffee}`,
        end: EDIT,
      }),
    );
  }
  if (f.isLogged("outing")) {
    rows.push(
      row({
        mark: stateMark("done"),
        name: "Outing",
        area: "social",
        value: outing.title,
        note: `${outing.from} to ${outing.to} · with ${outing.people}`,
        end: EDIT,
      }),
    );
  }
  if (f.isLogged("workout")) {
    rows.push(
      row({
        mark: stateMark("done"),
        name: "Workout",
        area: "gym",
        value: workout.title,
        note: `${workout.start} · ${workout.sets} · ${workout.duration}`,
        end: EDIT,
      }),
    );
  }
  if (f.isLogged("mood")) {
    rows.push(
      row({
        mark: stateMark("done"),
        name: "Mood and energy",
        area: "neutral",
        value: `Mood ${mood.mood} · Energy ${mood.energy}`,
        end: EDIT,
      }),
    );
  }
  return rows;
}

function figureCard({ area, label, value, badge, tone, note }) {
  return `<div class="tl-card">
  <p class="tl-card-label">${marker(area)}${label}</p>
  <p class="tl-card-value">${value}</p>
  <p class="tl-card-note"><span class="tl-badge" data-tone="${tone}">${badge}</span>${note}</p>
</div>`;
}

function figureStrip(f, weight, weightWeek) {
  const { sleepScore, sleepNight, runningWeek, alcoholFree, alcoholWeek } = f;
  const sleepGood = sleepScore.tone === "positive";
  const arrow = (trend) => icon(trend === "up" ? "arrow-right-up" : "arrow-right-down", "sm");
  return `<section class="tl-strip">
  ${figureCard({
    area: "body",
    label: "Weight",
    value: `${weight.text}<span class="tl-card-unit"> ${weight.unit}</span>`,
    badge: `${arrow(weightWeek.trend)}${weightWeek.text}`,
    tone: "ok",
    note: f.isLogged("weight") ? weightWeek.phrase : `${weightWeek.phrase} · on ${weight.last}`,
  })}
  ${figureCard({
    area: "sleep",
    label: "Sleep score",
    value: sleepScore.text,
    badge: `${arrow(sleepScore.trend)}${sleepScore.delta}`,
    tone: sleepGood ? "ok" : "problem",
    note: `${sleepScore.phrase} · ${sleepNight.duration}`,
  })}
  ${figureCard({
    area: "activity",
    label: "Running this week",
    value: `${runningWeek.km}<span class="tl-card-unit"> of ${runningWeek.goal}</span>`,
    badge: runningWeek.reached ? "Goal reached" : `${String(Math.round(runningWeek.fraction * 100))} %`,
    tone: runningWeek.reached ? "ok" : "neutral",
    note: runningWeek.runs,
  })}
  ${figureCard({
    area: "drinks",
    label: "Alcohol-free",
    value: timer(alcoholFree.slots),
    badge: `${alcoholWeek.drinks} of ${alcoholWeek.limit} drinks`,
    tone: "neutral",
    note: "this week",
  })}
</section>`;
}

function scorePanel(f) {
  const { score, scoreChange, scorePillars, scoreHistory } = f;
  const pillars = scorePillars
    .map(
      (pillar) => `<div class="tl-pillar">
  <p class="tl-pillar-head"><span>${pillar.label}</span><span class="tl-pillar-points"><b>${pillar.points}</b> / ${pillar.maximum}</span></p>
  ${bar(pillar.points / pillar.maximum)}
  <ul class="tl-criteria">${pillar.criteria
    .map((criterion) => `<li><span>${criterion.label}</span><span>${criterion.points} / ${criterion.maximum}</span></li>`)
    .join("")}</ul>
</div>`,
    )
    .join("");
  return `<aside class="tl-panel" data-check="score">
  <div class="tl-panel-top">
    <h3 class="eyebrow">Evolution score</h3>
    <p class="tl-score">${String(score.total)}<span class="tl-score-of">/ ${String(score.maximum)}</span></p>
    <p class="tl-score-change">${delta({ trend: "up", tone: "positive", text: `+${String(scoreChange.points)}` })} ${scoreChange.period}</p>
    <div class="tl-trend">${sparkline(scoreHistory, { width: 360, height: 88 })}</div>
  </div>
  <div class="tl-pillars">${pillars}</div>
</aside>`;
}

export function renderTaskList(f, { strip = false, leading = "plain" } = {}) {
  const { calendar, logState, streak, donePlans, weight, weightWeek } = f;
  const keyFigures = strip ? NO_ROWS : keyFigureRows(f);
  const goalFigures = goalFigureRows(f);
  const goals = goalRows(f, donePlans);
  const lastWeight = strip ? "" : `${weight.text} ${weight.unit} on ${weight.last}`;
  const agenda = calendar
    .map((event) => (event.allDay ? event.title : `${event.start} ${event.title}`))
    .join(" · ");
  const summary = `${String(logState.logged)} of ${String(logState.sections)} logged · streak ${streak.days} days`;
  const done = [
    ...runRows(f, donePlans),
    ...goals.done,
    ...keyFigures.done,
    ...goalFigures.done,
    ...(strip ? [] : weightRows(f, weight, weightWeek)),
    ...loggedRows(f),
  ];
  return `${appHeader(f)}
<p class="tl-agenda">${agenda === "" ? "" : `<span>${agenda}</span>`}<span class="tl-summary">${summary}</span></p>
<div class="tl">
  <div class="tl-main">
    ${strip ? figureStrip(f, weight, weightWeek) : ""}
    <div class="tl-sheet">
      ${toDo(f, lastWeight, leading)}
      ${group({ key: "watch", title: "To watch", mark: WATCH, rows: [...keyFigures.watch, ...goalFigures.watch, ...goals.watch] })}
      ${group({ key: "done", title: "Done", mark: stateMark("done"), rows: done })}
    </div>
  </div>
  ${scorePanel(f)}
</div>`;
}

export const taskListCss = `
.tl-agenda { display: flex; justify-content: space-between; gap: var(--space-4); margin-top: calc(var(--space-2) * -1); color: var(--color-text-muted); font: var(--text-body-large); }
.tl-summary { margin-left: auto; }
.tl { display: grid; grid-template-columns: minmax(0, 1fr) 424px; align-items: start; gap: var(--space-8); }
.tl-main { display: flex; flex-direction: column; gap: var(--space-4); min-width: 0; }
.tl-sheet, .tl-panel {
  border: var(--border-hairline) solid var(--color-hairline);
  border-radius: var(--radius-sheet);
  background: var(--color-surface-raised);
}
.tl-sheet { display: flex; flex-direction: column; overflow: hidden; }
.tl-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--size-control-lg);
  padding: 0 var(--space-5);
  background: var(--tl-head, var(--color-surface-hover));
  font: var(--text-title);
}
.tl-group[data-group="todo"] { --tl-head: var(--color-status-warning-surface); }
.tl-group[data-group="watch"] { --tl-head: var(--color-surface-hover); }
.tl-group[data-group="done"] { --tl-head: var(--color-status-ok-surface); }
.tl-count { color: var(--color-text-muted); font: var(--text-body); }
.tl-row {
  display: grid;
  grid-template-columns: var(--size-icon) 200px 104px minmax(0, 1.25fr) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
  min-height: 44px;
  padding: 0 var(--space-5);
  border-bottom: var(--border-hairline) solid var(--color-hairline-soft);
}
.tl-group:last-child .tl-row:last-child { border-bottom: none; }
.tl-name { font: var(--text-body-large-strong); white-space: nowrap; }
.tl-area { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font: var(--text-body); }
.tl-value { display: inline-flex; align-items: center; gap: var(--space-3); min-width: 0; white-space: nowrap; }
.tl-value .tm-u { font: var(--text-body); margin: 0 var(--space-2) 0 var(--space-1); }
.tl-note { color: var(--color-text-muted); font: var(--text-body); white-space: nowrap; }
.tl-end { display: inline-flex; justify-content: flex-end; min-width: var(--size-control); }
.tl-open { display: inline-flex; color: var(--color-text-muted); }
.tl-bar { display: inline-block; width: 96px; }
.tl-chip {
  display: inline-flex;
  align-items: center;
  height: var(--size-mark);
  padding: 0 var(--space-2);
  border-radius: var(--radius-full);
  background: var(--color-status-unknown-surface);
  color: var(--color-status-unknown-text);
  font: var(--text-caption-strong);
  white-space: nowrap;
}
.tl-chip[data-tone="problem"] { background: var(--color-status-problem-surface); color: var(--color-status-problem-text); }
.tl-chip[data-tone="warning"] { background: var(--color-status-warning-surface); color: var(--color-status-warning-text); }
.tl-chip[data-tone="ok"] { background: var(--color-status-ok-surface); color: var(--color-status-ok-text); }
.tl-next { color: var(--color-text-secondary); }
.tl-next .tl-name { font: var(--text-body-large); }
.tl-next .tl-value { color: var(--color-text-muted); font: var(--text-body); }
.st[data-state="watch"] { color: var(--color-status-warning-text); }
.tl-panel { display: flex; flex-direction: column; }
.tl-panel-top { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-6) var(--space-8); }
.tl-score { font: var(--text-score-narrow); letter-spacing: -0.02em; }
.tl-score-of { margin-left: var(--space-2); color: var(--color-text-muted); font: var(--text-score-unit); letter-spacing: 0; }
.tl-score-change { color: var(--color-text-muted); font: var(--text-body); }
.tl-trend { padding-top: var(--space-4); }
.tl-pillars { display: flex; flex-direction: column; }
.tl-pillar { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-5) var(--space-8); border-top: var(--border-hairline) solid var(--color-hairline); }
.tl-pillar-head { display: flex; justify-content: space-between; font: var(--text-body-large-strong); }
.tl-pillar-points { color: var(--color-text-muted); font-weight: 400; }
.tl-pillar-points b { color: var(--color-text-primary); font-weight: 500; }
.tl-criteria { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-1) var(--space-6); padding-top: var(--space-2); }
.tl-criteria li { display: flex; justify-content: space-between; color: var(--color-text-muted); font: var(--text-caption); }
.tl-criteria li span:last-child { color: var(--color-text-secondary); }
`;

export const taskList = {
  number: 3,
  key: "task-list",
  name: "Task list",
  idea: "Three groups, to do, to watch and done, one line per item; the score with its detail at the right.",
  theme: "default-dark",
  css: taskListCss,
  render: (f) => renderTaskList(f),
};
