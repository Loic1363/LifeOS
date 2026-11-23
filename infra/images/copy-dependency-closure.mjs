import { cpSync, existsSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import process from "node:process";

const MODULES = "node_modules";
const [root, target, ...wanted] = process.argv.slice(2);
if (root === undefined || target === undefined || wanted.length === 0) {
  throw new Error(
    "Usage: copy-dependency-closure.mjs <root> <target> <package>...",
  );
}

const installed = JSON.parse(
  readFileSync(join(root, MODULES, ".package-lock.json"), "utf8"),
).packages;

function locate(from, name) {
  let base = from;
  for (;;) {
    const candidate = `${base === "" ? "" : `${base}/`}${MODULES}/${name}`;
    if (candidate in installed) {
      return candidate;
    }
    if (base === "") {
      return null;
    }
    const parent = base.lastIndexOf(`/${MODULES}/`);
    base = parent < 0 ? "" : base.slice(0, parent);
  }
}

const closure = new Set();
const pending = wanted.map((name) => `${MODULES}/${name}`);
while (pending.length > 0) {
  const location = pending.pop();
  if (closure.has(location)) {
    continue;
  }
  const entry = installed[location];
  if (entry === undefined) {
    throw new Error(`${location} is not installed`);
  }
  closure.add(location);
  const names = Object.keys({
    ...(entry.dependencies ?? {}),
    ...(entry.optionalDependencies ?? {}),
  });
  for (const name of names) {
    const found = locate(location, name);
    if (found !== null && existsSync(join(root, found))) {
      pending.push(found);
    }
  }
}

for (const location of [...closure].sort()) {
  const source = join(root, location);
  cpSync(source, join(target, relative(MODULES, location)), {
    recursive: true,
    filter: (path) => !relative(source, path).split(sep).includes(MODULES),
  });
}
process.stdout.write(`Copied ${String(closure.size)} packages to ${target}\n`);
