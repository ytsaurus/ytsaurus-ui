import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archives = path.join(root, "overrides");
const sections = ["dependencies", "devDependencies", "optionalDependencies"];
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const write = (file, value) =>
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

function run(command, args, cwd, capture = false) {
  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, NX_DAEMON: "false", NX_INTERACTIVE: "false" },
    stdio: capture ? ["inherit", "pipe", "inherit"] : "inherit",
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} ${args.join(" ")} failed in ${cwd}`);
  return result.stdout;
}

function packages() {
  const result = new Map();
  for (const dir of fs.readdirSync(path.join(root, "packages"))) {
    const location = path.join(root, "packages", dir);
    const file = path.join(location, "package.json");
    if (!fs.existsSync(file)) continue;
    const manifest = read(file);
    if (manifest.scripts?.["prepare-local"]) {
      result.set(manifest.name, { location, manifest });
    }
  }
  return result;
}

function dependencies(
  manifest,
  available,
  runtimeOnly = false,
  found = new Set(),
) {
  const fields = runtimeOnly
    ? ["dependencies", "optionalDependencies"]
    : sections;
  for (const field of fields) {
    for (const name of Object.keys(manifest[field] || {})) {
      if (!available.has(name) || found.has(name)) continue;
      found.add(name);
      dependencies(available.get(name).manifest, available, runtimeOnly, found);
    }
  }
  return found;
}

function lerna(task, names) {
  if (!names.size) return;
  run(
    process.execPath,
    [
      path.join(root, "node_modules/lerna/dist/cli.js"),
      "run",
      task,
      ...[...names].flatMap((name) => ["--scope", name]),
      "--concurrency",
      "2",
      "--stream",
      "--skip-nx-cache",
    ],
    root,
  );
}

function pack() {
  const manifest = read(path.join(process.cwd(), "package.json"));
  if (manifest.scripts?.build) run("npm", ["run", "build"], process.cwd());
  fs.mkdirSync(archives, { recursive: true });
  const [result] = JSON.parse(
    run(
      "npm",
      ["pack", "--ignore-scripts", "--json", "--pack-destination", archives],
      process.cwd(),
      true,
    ),
  );
  write(path.join(archives, `${manifest.name.replace("/", "-")}.json`), result);
}

function snapshot(app) {
  return {
    manifest: read(path.join(app, "package.json")),
    lock: read(path.join(app, "package-lock.json")),
  };
}

function withoutLocalDependencies(manifest, names) {
  const result = structuredClone(manifest);
  for (const section of [...sections, "overrides"]) {
    if (!result[section]) continue;
    for (const name of names) delete result[section][name];
    if (!Object.keys(result[section]).length) delete result[section];
  }
  return result;
}

function checkChanges(before, after, names) {
  const changed = [];
  if (
    !isDeepStrictEqual(
      withoutLocalDependencies(before.manifest, names),
      withoutLocalDependencies(after.manifest, names),
    )
  )
    changed.push("package.json (non-local fields)");
  const normalizeLock = (lock) => {
    const result = structuredClone(lock);
    if (!result.packages)
      throw new Error("A package-lock with packages is required");
    result.packages[""] = withoutLocalDependencies(result.packages[""], names);
    for (const name of names) delete result.packages[`node_modules/${name}`];
    return result;
  };
  const oldLock = normalizeLock(before.lock);
  const newLock = normalizeLock(after.lock);
  for (const location of new Set([
    ...Object.keys(oldLock.packages),
    ...Object.keys(newLock.packages),
  ])) {
    if (
      !isDeepStrictEqual(oldLock.packages[location], newLock.packages[location])
    ) {
      changed.push(location || "package-lock.json (root)");
    }
  }
  delete oldLock.packages;
  delete newLock.packages;
  if (!isDeepStrictEqual(oldLock, newLock))
    changed.push("package-lock.json (metadata)");
  if (changed.length) {
    throw new Error(
      `Local packages changed other dependencies:\n${changed.join("\n")}\nUpdate the baseline dependencies and lockfile explicitly.`,
    );
  }
}

function install(app, available, clean, check) {
  const modules = path.join(app, "node_modules");
  const backup = `${modules}.bak`;
  const hidden =
    app === path.join(root, "packages/ui") &&
    fs.existsSync(backup) &&
    !fs.existsSync(modules);
  if (hidden) fs.renameSync(backup, modules);
  try {
    installApp(app, available, clean, check);
  } finally {
    if (hidden && fs.existsSync(modules)) fs.renameSync(modules, backup);
  }
}

function installApp(app, available, clean, check) {
  const before = snapshot(app);
  const manifest = structuredClone(before.manifest);
  const names = dependencies(manifest, available);
  const runtime = dependencies(manifest, available, true);
  const files = [];
  fs.mkdirSync(path.join(app, "overrides"), { recursive: true });
  for (const name of names) {
    const { filename } = read(
      path.join(archives, `${name.replace("/", "-")}.json`),
    );
    const source = path.join(archives, filename);
    const target = path.join(app, "overrides", filename);
    if (source !== target) fs.copyFileSync(source, target);
    const section = runtime.has(name) ? "dependencies" : "devDependencies";
    // Keep optional/direct dependency classification when it already exists.
    const existing = sections.find((key) => manifest[key]?.[name]);
    const destination = existing || section;
    manifest[destination] ??= {};
    manifest[destination][name] = `file:overrides/${filename}`;
    manifest.overrides ??= {};
    manifest.overrides[name] = `$${name}`;
    files.push(`./overrides/${filename}`);
  }
  write(path.join(app, "package.json"), manifest);
  run(
    "npm",
    [
      "install",
      "--install-strategy=nested",
      "--prefer-dedupe",
      ...(clean ? ["--package-lock-only", "--ignore-scripts"] : []),
      ...files,
    ],
    app,
  );
  if (check) checkChanges(before, snapshot(app), names);
  if (clean) run("npm", ["ci"], app);
}

try {
  const [command, ...targets] = process.argv.slice(2);
  if (command === "pack") {
    pack();
  } else {
    if (
      !["setup", "dependencies", "setup-app", "install", "check"].includes(
        command,
      ) ||
      !targets.length
    ) {
      throw new Error(
        "Usage: local-packages.mjs <setup|dependencies|setup-app|install|check> <app> [app...] | pack",
      );
    }
    if (!fs.existsSync(path.join(root, "node_modules/lerna/dist/cli.js"))) {
      if (!["setup", "dependencies"].includes(command))
        throw new Error("Run deps:install before deps:ytsaurus");
      // Install tools without invoking the root postinstall recursively.
      run("npm", ["ci", "--ignore-scripts"], root);
    }
    const available = packages();
    const apps = targets.map((target) => path.resolve(target));
    const names = new Set(
      apps.flatMap((app) => [
        ...dependencies(read(path.join(app, "package.json")), available),
      ]),
    );
    if (["setup", "dependencies"].includes(command))
      lerna("deps:install", names);
    if (command !== "dependencies") {
      lerna("prepare-local", names);
      for (const app of apps) {
        install(
          app,
          available,
          ["setup", "setup-app"].includes(command),
          command === "check" || process.env.CHECK_LOCAL_DEPS === "1",
        );
      }
    }
  }
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
