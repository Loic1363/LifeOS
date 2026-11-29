import { appHeader } from "../page.mjs";
import { button, marker, planActions } from "../parts.mjs";

const lowerFirst = (text) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

function lead(f) {
  const { openPlans, donePlans, nextPlan } = f;
  if (openPlans.length === 0) {
    return `<section class="ed-top" data-check="plans">
  <p class="ed-kicker">Now</p>
  <h2 class="ed-lead">Nothing is planned today. <b>${nextPlan.title}</b> ${nextPlan.relativeDay.toLowerCase()}, ${nextPlan.note}.</h2>
</section>`;
  }
  const [first, second] = openPlans;
  const done = donePlans
    .map((plan) => (plan.percent === undefined ? plan.title : `${plan.title} (${plan.value})`))
    .join(", ");
  return `<section class="ed-top" data-check="plans">
  <p class="ed-kicker">Now</p>
  <h2 class="ed-lead">Two things left today: <b>${first.title}</b>, <span class="problem">${lowerFirst(first.value)}</span>, and <b>${second.title}</b>, ${lowerFirst(second.detail)}.</h2>
  <ul class="ed-acts">${openPlans
    .map((plan) => `<li><span class="ed-acts-name">${plan.title}</span>${planActions(plan, "primary")}</li>`)
    .join("")}</ul>
  <p class="ed-aside">Done: ${done}. ${nextPlan.relativeDay}: ${nextPlan.title}, ${nextPlan.note}.</p>
</section>`;
}

const brief = (area, label, sentence) =>
  `<li class="ed-brief"><p class="ed-kicker">${marker(area)}${label}</p><p class="ed-text">${sentence}</p></li>`;

function briefs(f) {
  const { sleepNight, sleepScore, run, steps, runningWeek, weight, weightWeek, weightMilestone } = f;
  const { alcoholFree, alcoholWeek, drinksToday, workout, gymWeek, learningToday, outing, calendar, mood } = f;
  const week = sleepScore.tone === "positive" ? "above" : "below";
  const items = [
    brief(
      "sleep",
      "Sleep",
      `You slept <b>${sleepNight.duration}</b>, from ${sleepNight.from} to ${sleepNight.to}. A sleep score of <b>${sleepScore.text}</b>, ${sleepScore.delta} ${week} your week.`,
    ),
    brief(
      "activity",
      "Activity",
      run === null
        ? `<b>${steps.text} steps</b> ${steps.phrase}. <b>${runningWeek.km} km</b> this week, of ${runningWeek.goal}.`
        : `<b>${run.distance}</b> this morning at ${run.pace}: your longest run. <b>${runningWeek.km} km</b> this week, past the ${runningWeek.goal} goal.`,
    ),
    brief(
      "body",
      "Body",
      weight.logged
        ? `<b>${weight.text} ${weight.unit}</b>, down ${weightWeek.text} this week. <b>${weightMilestone.remaining}</b> to the next milestone, ${weightMilestone.estimate}.`
        : `No weigh-in yet. <b>${weight.text} ${weight.unit}</b> on ${weight.last}, down ${weightWeek.text} this week. <b>${weightMilestone.remaining}</b> to the next milestone.`,
    ),
    brief(
      "drinks",
      "Drinks",
      drinksToday.logged
        ? `Alcohol-free for <b>${alcoholFree.text}</b>. <b>${alcoholWeek.drinks} drinks</b> this week, of ${alcoholWeek.limit} at most. Water ${drinksToday.water} and ${drinksToday.coffee} of coffee today.`
        : `Alcohol-free for <b>${alcoholFree.text}</b>. <b>No drink</b> this week.`,
    ),
    brief(
      "gym",
      "Gym",
      workout.logged
        ? `<b>${workout.title}</b> at ${workout.start}: ${workout.sets} in ${workout.duration}. <b>${gymWeek.sessions} of ${gymWeek.target}</b> sessions this week.`
        : `<b>${gymWeek.sessions} of ${gymWeek.target}</b> sessions this week.`,
    ),
    brief(
      "learning",
      "Learning",
      learningToday.logged
        ? `<b>${learningToday.episodes}</b> and <b>${learningToday.pages}</b> today.`
        : `This week, <b>${learningToday.weekPages}</b> and <b>${learningToday.weekEpisodes}</b>.`,
    ),
  ];
  if (outing.logged) {
    const [weekend, dinner] = calendar;
    items.push(
      brief(
        "social",
        "Social",
        `<b>${outing.title}</b> with ${outing.people}, ${outing.from} to ${outing.to}. ${dinner.title} at ${dinner.start}, on the ${lowerFirst(weekend.title)}.`,
      ),
    );
  }
  if (mood.logged) {
    items.push(brief("neutral", "Mood and energy", `Mood <b>${mood.mood}</b>, energy <b>${mood.energy}</b>.`));
  }
  return `<ul class="ed-briefs">${items.join("")}</ul>`;
}

function ruler(pillars) {
  const total = pillars.reduce((sum, pillar) => sum + pillar.maximum, 0);
  const segments = pillars
    .map(
      (pillar) =>
        `<span class="ed-seg" style="flex: ${String(pillar.maximum / total)}"><i style="width:${((pillar.points / pillar.maximum) * 100).toFixed(1)}%"></i></span>`,
    )
    .join("");
  const labels = pillars
    .map(
      (pillar) =>
        `<span class="ed-seg-label" style="flex: ${String(pillar.maximum / total)}">${pillar.label}<br><b>${pillar.points}</b> / ${pillar.maximum}</span>`,
    )
    .join("");
  return `<div class="ed-ruler">${segments}</div><div class="ed-ruler-labels">${labels}</div>`;
}

function rail(f) {
  const { score, scoreChange, scorePillars, logState, streak } = f;
  const logged =
    logState.logged === logState.sections
      ? `<p class="ed-text">Everything is logged: <b>${String(logState.logged)} of ${String(logState.sections)}</b>. A streak of <b>${streak.days} days</b>.</p>`
      : `<p class="ed-text">Nothing is logged yet: <b>${String(logState.logged)} of ${String(logState.sections)}</b>. A streak of <b>${streak.days} days</b> to keep.</p>
<p class="ed-log">${button("Log weight")}${button("Log drinks")}${button("Log mood")}</p>`;
  return `<aside class="ed-rail">
  <section data-check="score">
    <p class="ed-kicker">Evolution score</p>
    <p class="ed-score">${String(score.total)}</p>
    <p class="ed-text">out of ${String(score.maximum).replace(/(\d)(\d{3})$/, "$1,$2")}. Up <b>${String(scoreChange.points)}</b> ${scoreChange.period}.</p>
    ${ruler(scorePillars)}
  </section>
  <section>
    <p class="ed-kicker">The log</p>
    ${logged}
  </section>
</aside>`;
}

function render(f) {
  return `${appHeader(f)}
<div class="ed">
  <div class="ed-main">
    ${lead(f)}
    ${briefs(f)}
  </div>
  ${rail(f)}
</div>`;
}

const css = `
.ed { display: grid; grid-template-columns: minmax(0, 1fr) 448px; align-items: start; gap: var(--space-16); padding-top: var(--space-5); }
.ed-main { display: flex; flex-direction: column; gap: var(--space-10); min-width: 0; }
.ed-kicker { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font: var(--text-label); letter-spacing: 0.04em; text-transform: uppercase; }
.ed-top { display: flex; flex-direction: column; gap: var(--space-4); }
.ed-lead { max-width: 1040px; font: 500 44px/52px var(--font-sans); letter-spacing: -0.015em; }
.ed-lead b { font-weight: 600; }
.ed-acts { display: flex; flex-wrap: wrap; gap: var(--space-3) var(--space-12); padding-top: var(--space-2); }
.ed-acts li { display: flex; align-items: center; gap: var(--space-4); }
.ed-acts-name { font: var(--text-heading-sm); }
.ed-aside { color: var(--color-text-muted); font: var(--text-reading); }
.ed-briefs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 var(--space-12); border-top: var(--border-hairline) solid var(--color-text-primary); }
.ed-brief { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-5) 0 var(--space-6); border-bottom: var(--border-hairline) solid var(--color-hairline); }
.ed-text { color: var(--color-text-secondary); font: 400 24px/32px var(--font-sans); letter-spacing: -0.005em; }
.ed-text b { color: var(--color-text-primary); font-weight: 600; }
.ed-rail { display: flex; flex-direction: column; }
.ed-rail > section { display: flex; flex-direction: column; gap: var(--space-3); padding-bottom: var(--space-8); }
.ed-rail > section + section { padding-top: var(--space-6); border-top: var(--border-hairline) solid var(--color-text-primary); }
.ed-score { margin: var(--space-2) 0 0 -6px; font: var(--text-score); letter-spacing: -0.03em; }
.ed-ruler { display: flex; gap: var(--space-1); padding-top: var(--space-4); }
.ed-seg { height: var(--space-2); background: var(--chart-progress-track); }
.ed-seg i { display: block; height: 100%; background: var(--chart-progress-fill); }
.ed-ruler-labels { display: flex; gap: var(--space-1); color: var(--color-text-muted); font: var(--text-body); }
.ed-ruler-labels b { color: var(--color-text-primary); font-weight: 600; }
.ed-log { display: flex; gap: var(--space-2); padding-top: var(--space-2); }
`;

export const editorial = {
  number: 5,
  key: "editorial",
  name: "Editorial",
  idea: "The day told in short sentences set large, the score as the one giant figure.",
  theme: "default",
  css,
  render,
};
