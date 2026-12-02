#!/usr/bin/env node
// Launcher for the native `andromeda` binary, modelled on openai/codex's codex-cli.
//
// Resolution order:
//   1. An optional per-platform package (e.g. andromeda-cli-darwin-arm64) holding vendor/<triple>/bin/andromeda
//   2. This package's own vendor/<triple>/bin/andromeda (filled by scripts/stage_native.py)

import { spawn } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { constants } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = realpathSync(path.join(__dirname, ".."));

const TARGETS = {
  "darwin-arm64": "aarch64-apple-darwin",
  "darwin-x64": "x86_64-apple-darwin",
  "linux-arm64": "aarch64-unknown-linux-musl",
  "linux-x64": "x86_64-unknown-linux-musl",
  "android-arm64": "aarch64-unknown-linux-musl",
  "android-x64": "x86_64-unknown-linux-musl",
  "win32-arm64": "aarch64-pc-windows-msvc",
  "win32-x64": "x86_64-pc-windows-msvc",
};

const { platform, arch } = process;
const platformKey = `${platform === "android" ? "linux" : platform}-${arch}`;
const targetTriple = TARGETS[`${platform}-${arch}`];
if (!targetTriple) {
  console.error(`andromeda: unsupported platform: ${platform} (${arch})`);
  process.exit(1);
}

const exeName = platform === "win32" ? "andromeda.exe" : "andromeda";

function findBinary() {
  const candidates = [];
  try {
    const pkgJson = require.resolve(`andromeda-cli-${platformKey}/package.json`);
    candidates.push(path.join(path.dirname(pkgJson), "vendor"));
  } catch {
    // Optional platform package not installed; fall back to the local vendor dir.
  }
  candidates.push(path.join(packageRoot, "vendor"));

  for (const vendorRoot of candidates) {
    const bin = path.join(vendorRoot, targetTriple, "bin", exeName);
    if (existsSync(bin)) return bin;
  }
  console.error(
    `andromeda: no native binary for ${targetTriple}.\n` +
      `Looked in: ${candidates.map((c) => path.join(c, targetTriple, "bin")).join(", ")}\n` +
      `Build it with \`cargo build --release\` in andromeda/, then run \`npm run stage\` in andromeda-cli/.`,
  );
  process.exit(1);
}

const binaryPath = findBinary();
const args = process.argv.slice(2);
const env = { ...process.env, ANDROMEDA_MANAGED_PACKAGE_ROOT: packageRoot };

// Prefer replacing this process so the native binary owns signals and exit status directly.
if (platform !== "win32" && typeof process.execve === "function") {
  process.execve(binaryPath, [binaryPath, ...args], env);
}

const child = spawn(binaryPath, args, { stdio: "inherit", env });

child.on("error", (err) => {
  console.error(err);
  process.exit(1);
});

const forwarded = ["SIGINT", "SIGTERM", "SIGHUP"].filter(
  (sig) => !(platform === "win32" && sig === "SIGINT"),
);
for (const sig of forwarded) {
  process.on(sig, () => {
    if (!child.killed) child.kill(sig);
  });
}

child.on("exit", (code, signal) => {
  if (signal) {
    process.exitCode = 128 + (constants.signals[signal] ?? 0);
    process.removeAllListeners(signal);
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
