import { renderTaskList, taskListCss } from "./task-list.mjs";

const referenceLook = `
:root:has([data-direction="light"]) main { background: #f4f4f6; }
[data-direction="light"] {
  --lt-line: #ececef;
  --lt-shadow: 0 1px 2px rgba(20, 20, 20, 0.04), 0 8px 24px rgba(20, 20, 20, 0.05);
  --lt-radius: 16px;
}
[data-direction="light"] .tl-sheet,
[data-direction="light"] .tl-panel,
[data-direction="light"] .tl-card {
  border-color: var(--lt-line);
  border-radius: var(--lt-radius);
  background: var(--color-surface-raised);
  box-shadow: var(--lt-shadow);
}
[data-direction="light"] .tl-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-4); }
[data-direction="light"] .tl-card { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-4) var(--space-5) var(--space-5); border-width: var(--border-hairline); border-style: solid; }
[data-direction="light"] .tl-card-label { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text-secondary); font: var(--text-body-large); }
[data-direction="light"] .tl-card-value { font: var(--text-figure); white-space: nowrap; }
[data-direction="light"] .tl-card-value .tm-u { margin-right: var(--space-2); }
[data-direction="light"] .tl-card-unit { color: var(--color-text-muted); font: var(--text-reading); }
[data-direction="light"] .tl-card-note { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font: var(--text-body); white-space: nowrap; }
[data-direction="light"] .tl-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: var(--size-mark);
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-delta-neutral-surface);
  color: var(--color-delta-neutral-text);
  font: var(--text-caption-strong);
}
[data-direction="light"] .tl-badge[data-tone="ok"] { background: var(--color-delta-positive-surface); color: var(--color-delta-positive-text); }
[data-direction="light"] .tl-badge[data-tone="problem"] { background: var(--color-delta-negative-surface); color: var(--color-delta-negative-text); }
[data-direction="light"] .tl-sheet { gap: var(--space-2); padding: var(--space-3); }
[data-direction="light"] .tl-head { height: 36px; padding: 0 var(--space-3); border-radius: 10px; }
[data-direction="light"] .tl-group[data-group="todo"] { --tl-head: #fff1e3; }
[data-direction="light"] .tl-group[data-group="watch"] { --tl-head: #eef1fb; }
[data-direction="light"] .tl-group[data-group="done"] { --tl-head: #e6f6ec; }
[data-direction="light"] .tl-count {
  min-width: var(--size-mark);
  padding: 0 var(--space-1);
  border-radius: var(--radius-md);
  background: var(--color-surface-raised);
  color: var(--color-text-secondary);
  font: var(--text-caption-strong);
  line-height: var(--size-mark);
  text-align: center;
}
[data-direction="light"] .tl-row { min-height: 48px; padding: 0 var(--space-3); border-bottom-color: var(--lt-line); }
[data-direction="light"] .tl-group .tl-row:last-child { border-bottom: none; }
[data-direction="light"] .tl-area {
  --pill: var(--color-card-neutral-tint);
  --pill-text: var(--color-text-secondary);
  justify-self: start;
  height: 22px;
  padding: 0 var(--space-2);
  border-radius: var(--radius-full);
  background: var(--pill);
  color: var(--pill-text);
  font: var(--text-caption-strong);
}
[data-direction="light"] .tl-area[data-area="body"] { --pill: var(--color-area-body-tint); --pill-text: var(--color-area-body-edge); }
[data-direction="light"] .tl-area[data-area="sleep"] { --pill: var(--color-area-sleep-tint); --pill-text: var(--color-area-sleep-edge); }
[data-direction="light"] .tl-area[data-area="activity"] { --pill: var(--color-area-activity-tint); --pill-text: var(--color-area-activity-edge); }
[data-direction="light"] .tl-area[data-area="drinks"] { --pill: var(--color-area-drinks-tint); --pill-text: var(--color-area-drinks-edge); }
[data-direction="light"] .tl-area[data-area="social"] { --pill: var(--color-area-social-tint); --pill-text: var(--color-area-social-edge); }
[data-direction="light"] .tl-area[data-area="learning"] { --pill: var(--color-area-learning-tint); --pill-text: var(--color-area-learning-edge); }
[data-direction="light"] .tl-area[data-area="gym"] { --pill: var(--color-area-gym-tint); --pill-text: var(--color-area-gym-edge); }
[data-direction="light"] .tl-row .st[data-state="done"],
[data-direction="light"] .tl-head .st[data-state="done"] {
  border-radius: var(--radius-full);
  background: var(--color-status-ok-text);
  color: var(--color-surface-raised);
}
[data-direction="light"] .st[data-state="watch"] { color: #5b6ad9; }
[data-direction="light"] .tl-head .st-ring,
[data-direction="light"] .tl-group[data-group="todo"] .tl-head .st { color: #d9770b; border-color: #d9770b; }
[data-direction="light"] .tl-pillar { border-top-color: var(--lt-line); }
`;

export const light = {
  number: 7,
  key: "light",
  name: "Light",
  idea: "Direction 3 redrawn close to the references: four figures with a badge, tinted group bars, soft white panels.",
  theme: "default",
  css: `${taskListCss}${referenceLook}`,
  render: (f) => renderTaskList(f, { strip: true, leading: "primary" }),
};
