import { icon } from "./icons.mjs";

export const escapeHtml = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export const marker = (area, size = "sm") =>
  `<span class="mk" data-area="${area}" data-size="${size}"></span>`;

const STATE_ICONS = {
  done: "check-circle",
  declined: "close-circle",
  postponed: "round-arrow-right",
  missed: "flag",
};

export function stateMark(state) {
  const drawing =
    state === "planned"
      ? '<span class="st-ring"></span>'
      : icon(STATE_ICONS[state]);
  return `<span class="st" data-state="${state}">${drawing}</span>`;
}

export const button = (label, variant = "plain", size = "md") =>
  `<button type="button" class="btn" data-variant="${variant}" data-size="${size}">${escapeHtml(label)}</button>`;

export const link = (label) =>
  `<button type="button" class="lnk">${escapeHtml(label)}</button>`;

export function planActions(plan, leading = "plain") {
  const [first, ...others] = plan.actions;
  const lead = first === "Done" ? button(first, leading) : link(first);
  return `<span class="acts">${lead}${others.map(link).join("")}</span>`;
}

export function bar(fraction, tone = "ink") {
  const share = Math.max(0, Math.min(1, fraction)) * 100;
  return `<span class="bar" data-tone="${tone}"><i style="width:${share.toFixed(1)}%"></i></span>`;
}

const TREND_ICONS = { up: "arrow-right-up", down: "arrow-right-down" };

export function delta({ trend, tone, text }) {
  const arrow = trend in TREND_ICONS ? icon(TREND_ICONS[trend], "sm") : "";
  return `<span class="dl" data-tone="${tone}">${arrow}${escapeHtml(text)}</span>`;
}

export function timer(slots) {
  return `<span class="tm">${slots
    .map(([value, unit]) => `<span class="tm-v">${value}</span><span class="tm-u">${unit}</span>`)
    .join("")}</span>`;
}

export function sparkline(values, { width, height, inset = 6, marker: withMarker = true }) {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const span = highest - lowest || 1;
  const step = (width - inset * 2) / (values.length - 1);
  const points = values.map((value, index) => [
    inset + index * step,
    inset + (1 - (value - lowest) / span) * (height - inset * 2),
  ]);
  const path = points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  const [lastX, lastY] = points.at(-1);
  const drop = withMarker
    ? `<line class="sp-drop" x1="${lastX.toFixed(1)}" y1="${lastY.toFixed(1)}" x2="${lastX.toFixed(1)}" y2="${height}"></line>`
    : "";
  return `<svg class="sp" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">${drop}<path class="sp-line" d="${path}"></path><circle class="sp-dot" cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="3"></circle></svg>`;
}

export function pillarBars(pillars, { withParts = false } = {}) {
  return `<div class="pl">${pillars
    .map(
      (pillar) => `<div class="pl-row">
  <div class="pl-head"><span class="pl-name">${pillar.label}</span>${withParts ? `<span class="pl-parts">${pillar.parts}</span>` : ""}<span class="pl-points"><b>${pillar.points}</b> / ${pillar.maximum}</span></div>
  ${bar(pillar.points / pillar.maximum)}
</div>`,
    )
    .join("")}</div>`;
}

export const baseCss = `
.mock {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
  color: var(--color-text-primary);
  font: var(--text-body-large);
  font-variant-numeric: proportional-nums;
}
.mock *, .mock *::before, .mock *::after { box-sizing: border-box; }
:where(.mock h2, .mock h3, .mock p, .mock ul, .mock ol) { margin: 0; padding: 0; }
:where(.mock ul, .mock ol) { list-style: none; }
.mk {
  --mk: var(--color-marker-neutral);
  display: inline-block;
  flex: none;
  width: var(--size-marker-sm);
  height: var(--size-marker-sm);
  border-radius: var(--radius-marker);
  background: var(--mk);
}
.mk[data-size="md"] { width: var(--size-marker-md); height: var(--size-marker-md); }
.mk[data-area="body"] { --mk: var(--color-area-body-accent); }
.mk[data-area="sleep"] { --mk: var(--color-area-sleep-accent); }
.mk[data-area="activity"] { --mk: var(--color-area-activity-accent); }
.mk[data-area="heart"] { --mk: var(--color-area-heart-accent); }
.mk[data-area="drinks"] { --mk: var(--color-area-drinks-accent); }
.mk[data-area="social"] { --mk: var(--color-area-social-accent); }
.mk[data-area="learning"] { --mk: var(--color-area-learning-accent); }
.mk[data-area="gym"] { --mk: var(--color-area-gym-accent); }
.mk[data-area="home"] { --mk: var(--color-home-accent); }
.ic { display: inline-flex; flex: none; width: var(--size-icon); height: var(--size-icon); }
.ic[data-size="sm"] { width: var(--size-icon-sm); height: var(--size-icon-sm); }
.ic[data-size="lg"] { width: var(--size-mark); height: var(--size-mark); }
.ic svg { width: 100%; height: 100%; }
.st {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--size-icon);
  height: var(--size-icon);
  color: var(--color-text-muted);
}
.st[data-state="done"] { color: var(--color-status-ok-text); }
.st[data-state="missed"] { color: var(--color-status-problem-text); }
.st-ring {
  width: calc(100% - 2 * var(--border-hairline));
  height: calc(100% - 2 * var(--border-hairline));
  border: var(--border-focus) solid var(--color-border-control);
  border-radius: var(--radius-full);
}
.btn {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  height: var(--size-control);
  padding: 0 var(--space-3);
  border: var(--border-hairline) solid var(--color-border-control);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
  color: var(--color-text-primary);
  font: var(--text-body-strong);
  white-space: nowrap;
}
.btn[data-variant="primary"] {
  border-color: var(--color-action-primary);
  background: var(--color-action-primary);
  color: var(--color-text-on-primary);
}
.btn[data-size="lg"] { height: var(--size-control-lg); padding: 0 var(--space-5); font: var(--text-body-large-strong); }
.btn[data-size="sm"] { height: var(--size-control-sm); padding: 0 var(--space-2); font: var(--text-caption-strong); border-radius: var(--radius-md); }
.lnk {
  padding: 0;
  border: none;
  background: none;
  color: var(--color-text-secondary);
  font: var(--text-caption-strong);
  text-decoration: underline;
  text-underline-offset: var(--border-focus);
  white-space: nowrap;
}
.acts { display: inline-flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-3); }
.bar {
  display: block;
  height: var(--chart-progress-height);
  border-radius: var(--radius-full);
  background: var(--chart-progress-track);
  overflow: hidden;
}
.bar > i { display: block; height: 100%; border-radius: inherit; background: var(--chart-progress-fill); }
.bar[data-tone="muted"] > i { background: var(--chart-progress-muted); }
.dl { display: inline-flex; align-items: center; gap: var(--space-1); font-weight: 500; }
.dl[data-tone="positive"] { color: var(--color-headline-positive); }
.dl[data-tone="negative"] { color: var(--color-headline-negative); }
.tm { display: inline-flex; align-items: baseline; font-variant-numeric: tabular-nums; }
.tm-u { margin: 0 var(--space-3) 0 var(--space-1); color: var(--color-text-muted); font: var(--text-timer-unit); }
.tm-u:last-child { margin-right: 0; }
.sp { display: block; overflow: visible; }
.sp-line { fill: none; stroke: var(--chart-line-color); stroke-width: var(--chart-line-width); stroke-linecap: round; stroke-linejoin: round; }
.sp-dot { fill: var(--chart-marker-color); }
.sp-drop { stroke: var(--chart-marker-color); stroke-width: 1; stroke-dasharray: var(--chart-marker-dash); }
.pl { display: flex; flex-direction: column; gap: var(--space-4); }
.pl-row { display: flex; flex-direction: column; gap: var(--space-2); }
.pl-head { display: flex; align-items: baseline; gap: var(--space-2); font: var(--text-body-large); }
.pl-name { font-weight: 500; }
.pl-parts { color: var(--color-text-muted); font: var(--text-body); }
.pl-points { margin-left: auto; color: var(--color-text-muted); white-space: nowrap; }
.pl-points b { color: var(--color-text-primary); font-weight: 500; }
.muted { color: var(--color-text-muted); }
.problem { color: var(--color-status-problem-text); }
.eyebrow { color: var(--color-text-muted); font: var(--text-label); }
`;
