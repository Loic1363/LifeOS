// Screenshots through headless Microsoft Edge and its DevTools protocol.
// Usage: node shoot.mjs <profile-dir> <job.json>
// job.json: [{ "url": "file:///…", "out": "…png", "w": 1600, "h": 1000, "dsf": 1,
//              "css": "optional extra CSS", "reducedMotion": false }]
// The browser runs with its own temporary profile and with extensions off.
import fs from "node:fs";
import { spawn } from "node:child_process";

const [profile, jobFile] = process.argv.slice(2);
const jobs = JSON.parse(fs.readFileSync(jobFile, "utf8"));
const candidates = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  ...["C:/Program Files (x86)/Microsoft/EdgeCore"].flatMap((d) =>
    fs.existsSync(d) ? fs.readdirSync(d).map((v) => `${d}/${v}/msedge.exe`) : [],
  ),
];
const exe = candidates.find((p) => fs.existsSync(p));
if (!exe) throw new Error("Microsoft Edge not found");

const port = 9300 + Math.floor(Math.random() * 400);
const child = spawn(
  exe,
  [
    "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    "--disable-extensions", "--no-first-run", "--no-default-browser-check", "--disable-sync",
    "--disable-background-networking", "--hide-scrollbars", "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let version;
for (let i = 0; i < 50 && !version; i++) {
  await sleep(200);
  try {
    version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  } catch {}
}
if (!version) throw new Error("Edge did not start");

const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map();
const waiters = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result);
  } else if (m.method) {
    for (const w of [...waiters]) if (w.method === m.method && w.sessionId === m.sessionId) { waiters.splice(waiters.indexOf(w), 1); w.res(m.params); }
  }
});
const send = (method, params = {}, sessionId) =>
  new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
const once = (method, sessionId) => new Promise((res) => waiters.push({ method, sessionId, res }));

try {
for (const j of jobs) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Emulation.setDeviceMetricsOverride", { width: j.w, height: j.h, deviceScaleFactor: j.dsf ?? 1, mobile: false }, sessionId);
  if (j.reducedMotion !== undefined)
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: j.reducedMotion ? "reduce" : "no-preference" }] }, sessionId);
  const loaded = once("Page.loadEventFired", sessionId);
  await send("Page.navigate", { url: j.url }, sessionId);
  await loaded;
  if (j.css)
    await send("Runtime.evaluate", { expression: `(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(j.css)};document.head.appendChild(s)})()` }, sessionId);
  await send("Runtime.evaluate", { expression: "document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))", awaitPromise: true }, sessionId);
  if (j.eval) {
    const r = await send("Runtime.evaluate", { expression: j.eval, returnByValue: true, awaitPromise: true }, sessionId);
    console.log(j.out ?? j.url, "→", JSON.stringify(r.result.value));
  }
  if (j.out) {
    const { data } = await send("Page.captureScreenshot", { format: "png", clip: j.fullPage ? undefined : { x: 0, y: 0, width: j.w, height: j.h, scale: 1 }, captureBeyondViewport: false }, sessionId);
    fs.writeFileSync(j.out, Buffer.from(data, "base64"));
    console.log("wrote", j.out);
  }
  await send("Target.closeTarget", { targetId });
}
} finally {
  await send("Browser.close").catch(() => {});
  ws.close();
  await sleep(500);
  try { child.kill(); } catch {}
}
