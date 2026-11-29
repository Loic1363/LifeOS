import fs from "node:fs";
import { spawn } from "node:child_process";

const [profile, jobFile] = process.argv.slice(2);
const jobs = JSON.parse(fs.readFileSync(jobFile, "utf8"));
const candidates = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  ...["C:/Program Files (x86)/Microsoft/EdgeCore"].flatMap((folder) =>
    fs.existsSync(folder)
      ? fs.readdirSync(folder).map((version) => `${folder}/${version}/msedge.exe`)
      : [],
  ),
];
const executable = candidates.find((candidate) => fs.existsSync(candidate));
if (!executable) throw new Error("Microsoft Edge not found");

const port = 9300 + Math.floor(Math.random() * 400);
const child = spawn(
  executable,
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--disable-extensions",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-sync",
    "--disable-background-networking",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--allow-file-access-from-files",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

let version;
for (let attempt = 0; attempt < 50 && !version; attempt += 1) {
  await sleep(200);
  try {
    version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  } catch {
    version = undefined;
  }
}
if (!version) throw new Error("Edge did not start");

const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve) =>
  socket.addEventListener("open", resolve, { once: true }),
);
let sequence = 0;
const pending = new Map();
const waiters = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }
  if (!message.method) return;
  for (const waiter of [...waiters]) {
    if (waiter.method === message.method && waiter.sessionId === message.sessionId) {
      waiters.splice(waiters.indexOf(waiter), 1);
      waiter.resolve(message.params);
    }
  }
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    sequence += 1;
    pending.set(sequence, { resolve, reject });
    socket.send(JSON.stringify({ id: sequence, method, params, sessionId }));
  });
const once = (method, sessionId) =>
  new Promise((resolve) => waiters.push({ method, sessionId, resolve }));

const SETTLED =
  "document.fonts.ready.then(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))";
const PAGE_HEIGHT =
  "Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)";

try {
  for (const job of jobs) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", {
      targetId,
      flatten: true,
    });
    const metrics = (height) => ({
      width: job.w,
      height,
      deviceScaleFactor: job.dsf ?? 1,
      mobile: false,
    });
    await send("Page.enable", {}, sessionId);
    await send("Emulation.setDeviceMetricsOverride", metrics(job.h), sessionId);
    const loaded = once("Page.loadEventFired", sessionId);
    await send("Page.navigate", { url: job.url }, sessionId);
    await loaded;
    await send("Runtime.evaluate", { expression: SETTLED, awaitPromise: true }, sessionId);
    if (job.eval) {
      const measured = await send(
        "Runtime.evaluate",
        { expression: job.eval, returnByValue: true, awaitPromise: true },
        sessionId,
      );
      console.log(job.name ?? job.url, "→", JSON.stringify(measured.result.value));
    }
    let height = job.h;
    if (job.fullPage) {
      const measured = await send(
        "Runtime.evaluate",
        { expression: PAGE_HEIGHT, returnByValue: true },
        sessionId,
      );
      height = Math.max(job.h, measured.result.value);
      await send("Emulation.setDeviceMetricsOverride", metrics(height), sessionId);
      await send("Runtime.evaluate", { expression: SETTLED, awaitPromise: true }, sessionId);
    }
    if (job.out) {
      const { data } = await send(
        "Page.captureScreenshot",
        {
          format: "png",
          clip: { x: 0, y: 0, width: job.w, height, scale: 1 },
          captureBeyondViewport: false,
        },
        sessionId,
      );
      fs.writeFileSync(job.out, Buffer.from(data, "base64"));
      console.log("wrote", job.out, `${job.w}×${height}`);
    }
    await send("Target.closeTarget", { targetId });
  }
} finally {
  await send("Browser.close").catch(() => {});
  socket.close();
  await sleep(500);
  try {
    child.kill();
  } catch {
    console.log("the browser had already stopped");
  }
}
