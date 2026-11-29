import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { busyDay, countingFacts, quietDay } from "./content.mjs";
import { pageHtml } from "./page.mjs";
import { summaryPage } from "./summary.mjs";
import { focus } from "./directions/focus.mjs";
import { agenda } from "./directions/agenda.mjs";
import { taskList } from "./directions/task-list.mjs";
import { bento } from "./directions/bento.mjs";
import { editorial } from "./directions/editorial.mjs";
import { commandCenter } from "./directions/command-center.mjs";
import { light } from "./directions/light.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const exploration = path.resolve(here, "..");
const [workArgument, only] = process.argv.slice(2);
if (workArgument === undefined) {
  throw new Error("Usage: node build.mjs <work-dir> [direction-key]");
}
const work = path.resolve(workArgument);
fs.mkdirSync(work, { recursive: true });

const DIRECTIONS = [focus, agenda, taskList, bento, editorial, commandCenter, light];
const WIDTH = 1920;
const HEIGHT = 1080;
const SUMMARY_MINIMUM_HEIGHT = 480;

const MEASURE = `(() => {
  const box = (name) => {
    const element = document.querySelector('[data-check="' + name + '"]');
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return [Math.round(rect.top), Math.round(rect.bottom)];
  };
  const frame = document.querySelector('[data-testid="content-frame"]').getBoundingClientRect();
  const inside = [...document.querySelectorAll(".mock *")];
  const cut = inside
    .filter((element) => {
      const style = getComputedStyle(element);
      return style.overflowX !== "visible" && element.scrollWidth > element.clientWidth + 1;
    })
    .map((element) => element.className + ": " + element.textContent.trim().slice(0, 40));
  const outside = inside
    .filter((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && (rect.right > frame.right + 1 || rect.left < frame.left - 1);
    })
    .map((element) => element.className + ": " + element.textContent.trim().slice(0, 40));
  return {
    pageHeight: document.documentElement.scrollHeight,
    pageWidth: document.documentElement.scrollWidth,
    plans: box("plans"),
    log: box("log"),
    score: box("score"),
    cut: cut.slice(0, 6),
    outside: outside.slice(0, 6),
  };
})()`;

const chosen = DIRECTIONS.filter(
  (direction) => only === undefined || direction.key === only,
);
const jobs = [];
const usage = {};

for (const direction of chosen) {
  const name = `direction-${String(direction.number)}-${direction.key}`;
  usage[name] = {};
  for (const day of [busyDay, quietDay]) {
    const counting = countingFacts(day);
    const html = pageHtml({
      title: `${direction.name}, ${day.id} day`,
      theme: direction.theme,
      direction: direction.key,
      css: direction.css,
      content: direction.render(counting.facts),
    });
    const file = path.join(work, `${name}-${day.id}.html`);
    fs.writeFileSync(file, html);
    usage[name][day.id] = counting.report();
    const url = pathToFileURL(file).href;
    if (day.id === "busy") {
      jobs.push({
        name: `${name} busy`,
        url,
        w: WIDTH,
        h: HEIGHT,
        eval: MEASURE,
        out: path.join(exploration, `${name}.png`),
      });
      jobs.push({
        url,
        w: WIDTH,
        h: HEIGHT,
        fullPage: true,
        out: path.join(exploration, `${name}-full.png`),
      });
    } else {
      jobs.push({
        name: `${name} quiet`,
        url,
        w: WIDTH,
        h: HEIGHT,
        eval: MEASURE,
        out: path.join(exploration, `${name}-quiet.png`),
      });
    }
  }
  const { twice } = usage[name].busy;
  console.log(
    name,
    "shows",
    usage[name].busy.shown.length,
    "facts, leaves out",
    usage[name].busy.absent.join(", ") || "none",
    twice.length > 0 ? `READ TWICE: ${twice.join(", ")}` : "",
  );
}

if (only === undefined) {
  const summaryFile = path.join(work, "summary.html");
  fs.writeFileSync(
    summaryFile,
    summaryPage(
      DIRECTIONS.map((direction) => ({
        number: direction.number,
        name: direction.name,
        idea: direction.idea,
        image: pathToFileURL(
          path.join(exploration, `direction-${String(direction.number)}-${direction.key}.png`),
        ).href,
      })),
    ),
  );
  jobs.push({
    url: pathToFileURL(summaryFile).href,
    w: WIDTH,
    h: SUMMARY_MINIMUM_HEIGHT,
    fullPage: true,
    out: path.join(exploration, "summary.png"),
  });
}

fs.writeFileSync(path.join(work, "jobs.json"), JSON.stringify(jobs, null, 2));
fs.writeFileSync(path.join(work, "facts.json"), JSON.stringify(usage, null, 2));
console.log(`${String(jobs.length)} images to take: node shoot.mjs <profile-dir> ${path.join(work, "jobs.json")}`);
