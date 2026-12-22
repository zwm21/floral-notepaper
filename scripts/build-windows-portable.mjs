import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseVersionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const maxWindowsVersionPart = 65_535;

function runGit(args, options = {}) {
  return execFileSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 128 * 1024 * 1024,
    ...options,
  });
}

function readBaseVersion() {
  const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  return packageJson.version;
}

function validateBaseVersion(version) {
  if (typeof version !== "string" || !baseVersionPattern.test(version)) {
    throw new Error(`package.json version must be stable MAJOR.MINOR.PATCH, got: ${version}`);
  }

  for (const part of version.split(".").map(Number)) {
    if (part > maxWindowsVersionPart) {
      throw new Error(
        `package.json version contains a Windows version part above 65535: ${version}`,
      );
    }
  }
}

function hashDirtyWorkspace() {
  const hash = createHash("sha256");
  hash.update(
    runGit(["diff", "--binary", "--no-ext-diff", "--no-textconv", "HEAD"], { encoding: null }),
  );

  const untracked = runGit(["ls-files", "--others", "--exclude-standard", "-z"], {
    encoding: null,
  })
    .toString("utf8")
    .split("\0")
    .filter(Boolean)
    .sort();

  for (const relativePath of untracked) {
    hash.update(relativePath);
    hash.update("\0");
    hash.update(fs.readFileSync(path.join(repoRoot, relativePath)));
    hash.update("\0");
  }

  return hash.digest("hex").slice(0, 8);
}

function collectGitInfo() {
  const insideWorkTree = runGit(["rev-parse", "--is-inside-work-tree"]).trim();
  if (insideWorkTree !== "true") {
    throw new Error("Portable builds must run inside a Git work tree.");
  }

  const shallow = runGit(["rev-parse", "--is-shallow-repository"]).trim();
  if (shallow === "true") {
    throw new Error(
      "Portable builds require complete Git history; shallow clones are not supported.",
    );
  }

  const commit = runGit(["rev-parse", "HEAD"]).trim();
  const shortCommit = runGit(["rev-parse", "--short=7", "HEAD"]).trim();
  const totalCommitCount = Number(runGit(["rev-list", "--count", "HEAD"]).trim());
  const versionBaseCommit =
    runGit(["log", "-1", "--format=%H", "-G", '^  "version":', "--", "package.json"]).trim() ||
    null;
  const commitsSinceVersion = versionBaseCommit
    ? Number(runGit(["rev-list", "--count", `${versionBaseCommit}..HEAD`]).trim())
    : totalCommitCount;
  const branch = runGit(["branch", "--show-current"]).trim() || "HEAD";
  const status = runGit(["status", "--porcelain=v1", "--untracked-files=all"]);
  const dirty = status.trim().length > 0;

  if (!Number.isSafeInteger(totalCommitCount) || totalCommitCount < 0) {
    throw new Error(`Invalid Git commit count: ${totalCommitCount}`);
  }
  if (!Number.isSafeInteger(commitsSinceVersion) || commitsSinceVersion < 0) {
    throw new Error(`Invalid commits-since-version count: ${commitsSinceVersion}`);
  }

  return {
    commit,
    shortCommit,
    totalCommitCount,
    versionBaseCommit,
    commitsSinceVersion,
    branch,
    dirty,
    dirtyHash: dirty ? hashDirtyWorkspace() : null,
  };
}

export function computeBuildInfo({
  baseVersion,
  totalCommitCount = 0,
  versionBaseCommit = null,
  commitsSinceVersion,
  dirty,
  dirtyHash = null,
  commit,
  shortCommit,
  branch,
  builtAt = new Date().toISOString(),
}) {
  validateBaseVersion(baseVersion);

  if (!Number.isSafeInteger(commitsSinceVersion) || commitsSinceVersion < 0) {
    throw new Error(`Invalid commits-since-version count: ${commitsSinceVersion}`);
  }
  if (dirty && !/^[0-9a-f]{8}$/.test(dirtyHash ?? "")) {
    throw new Error(
      "Dirty builds require an 8-character lowercase hexadecimal workspace fingerprint.",
    );
  }

  const buildNumber = commitsSinceVersion;
  if (buildNumber > maxWindowsVersionPart) {
    throw new Error(`Dynamic Windows build number exceeds 65535: ${buildNumber}`);
  }

  const dynamicVersion = `${baseVersion}.${buildNumber}`;
  const windowsVersion = dynamicVersion;
  const semverVersion = `${baseVersion}+${buildNumber}`;
  const artifactStem =
    `floral-notepaper-${windowsVersion}-x64-portable` + (dirty ? `-d${dirtyHash}` : "");

  return {
    schemaVersion: 1,
    baseVersion,
    dynamicVersion,
    windowsVersion,
    semverVersion,
    buildNumber,
    totalCommitCount,
    versionBaseCommit,
    commitsSinceVersion,
    commit,
    shortCommit,
    branch,
    arch: "x64",
    target: "x86_64-pc-windows-msvc",
    dirty,
    dirtyHash,
    builtAt,
    artifactStem,
    executableName: "floral-notepaper.exe",
  };
}

function parseArgs(argv) {
  const options = {
    output: "publish",
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      return { help: true };
    }
    if (argument === "--output") {
      const value = argv[index + 1];
      if (!value) throw new Error("--output requires a path.");
      options.output = value;
      index += 1;
      continue;
    }
    throw new Error(`Unknown argument: ${argument}`);
  }

  return options;
}

function printUsage() {
  console.log(
    [
      "Usage: npm run build:portable -- [--output <path>]",
      "",
      "Builds an unsigned Windows x64 portable package under publish/<name>-<version>-x64-portable/.",
    ].join("\n"),
  );
}

function main() {
  if (process.platform !== "win32") {
    throw new Error("This script only builds Windows portable executables.");
  }

  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printUsage();
    return;
  }

  const baseVersion = readBaseVersion();
  validateBaseVersion(baseVersion);
  const target = "x86_64-pc-windows-msvc";
  const buildInfo = computeBuildInfo({
    baseVersion,
    ...collectGitInfo(),
  });

  const outputRoot = path.isAbsolute(options.output)
    ? options.output
    : path.join(repoRoot, options.output);
  fs.mkdirSync(outputRoot, { recursive: true });

  const configDirectory = path.join(repoRoot, "src-tauri", "gen");
  fs.mkdirSync(configDirectory, { recursive: true });
  const configPath = path.join(configDirectory, "portable-build-config.json");
  const configOverlay = JSON.stringify({ version: buildInfo.semverVersion });
  fs.writeFileSync(configPath, `${configOverlay}\n`);

  console.log(
    [
      `Base version: ${buildInfo.baseVersion}`,
      `Dynamic version: ${buildInfo.dynamicVersion}`,
      `Windows version: ${buildInfo.windowsVersion}`,
      `Architecture: ${buildInfo.arch} (${buildInfo.target})`,
      `Commit: ${buildInfo.shortCommit} (${buildInfo.branch}, ${buildInfo.totalCommitCount} total)`,
      `Commits since version: ${buildInfo.commitsSinceVersion} (base ${buildInfo.versionBaseCommit?.slice(0, 7) ?? "unknown"})`,
      `Dirty: ${buildInfo.dirty ? `yes (${buildInfo.dirtyHash})` : "no"}`,
    ].join("\n"),
  );

  const buildArguments = [
    "run",
    "tauri",
    "--",
    "build",
    "--target",
    target,
    "--no-bundle",
    "--no-sign",
    "--ci",
    "--config",
    configPath,
  ];
  const npmCliPath =
    process.env.npm_execpath ??
    path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  if (!fs.existsSync(npmCliPath)) {
    throw new Error(`Unable to locate npm CLI: ${npmCliPath}`);
  }
  const result = spawnSync(process.execPath, [npmCliPath, ...buildArguments], {
    cwd: repoRoot,
    env: {
      ...process.env,
      FLORAL_BUILD_VERSION: buildInfo.dynamicVersion,
      TAURI_CONFIG: configOverlay,
    },
    stdio: "inherit",
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`Tauri portable build failed with exit code ${result.status}.`);
  }

  const binaryPath = path.join(
    repoRoot,
    "src-tauri",
    "target",
    target,
    "release",
    "floral-notepaper.exe",
  );
  if (!fs.existsSync(binaryPath)) {
    throw new Error(`Built executable was not found: ${binaryPath}`);
  }

  const versionScript = path.join(repoRoot, "scripts", "set-dotted-exe-version.ps1");
  let versionResult;
  for (const shell of ["pwsh", "powershell.exe"]) {
    versionResult = spawnSync(
      shell,
      [
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        versionScript,
        "-Path",
        binaryPath,
        "-Version",
        buildInfo.dynamicVersion,
      ],
      { stdio: "inherit" },
    );
    if (!versionResult.error) break;
  }
  if (!versionResult || versionResult.error || versionResult.status !== 0) {
    throw new Error(
      `Failed to rewrite executable version to ${buildInfo.dynamicVersion}: ${
        versionResult?.error?.message ?? `exit code ${versionResult?.status}`
      }`,
    );
  }

  const packageDir = path.join(outputRoot, buildInfo.artifactStem);
  fs.mkdirSync(packageDir, { recursive: true });
  const executablePath = path.join(packageDir, buildInfo.executableName);
  fs.copyFileSync(binaryPath, executablePath);

  console.log(`\nPortable package: ${packageDir}`);
  console.log(`Executable: ${executablePath}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(`\nBuild failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
