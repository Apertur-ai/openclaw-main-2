/**
 * Fly.io provisioning: create app, volume, secrets, and deploy OpenClaw.
 * Requires flyctl on PATH and FLY_API_TOKEN in env.
 */

import { execSync, spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { buildFlyToml } from "./fly-toml";
import {
  getInstance,
  updateInstanceStatus,
} from "./instance-store";

const FLY_ORG = process.env.FLY_ORG ?? "personal";
const FLY_REGION = process.env.FLY_REGION ?? "iad";

function runFly(args: string[], opts?: { cwd?: string; env?: NodeJS.ProcessEnv }): string {
  const env = { ...process.env, ...opts?.env };
  if (!env.FLY_API_TOKEN) {
    throw new Error("FLY_API_TOKEN is not set");
  }
  const result = execSync(`fly ${args.join(" ")}`, {
    encoding: "utf-8",
    cwd: opts?.cwd,
    env,
  });
  return result.trim();
}

function runFlyAsync(
  args: string[],
  opts?: { cwd?: string; env?: NodeJS.ProcessEnv }
): Promise<void> {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, ...opts?.env };
    if (!env.FLY_API_TOKEN) {
      reject(new Error("FLY_API_TOKEN is not set"));
      return;
    }
    const child = spawn("fly", args, {
      cwd: opts?.cwd,
      env,
      stdio: "inherit",
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`fly exited with code ${code}`));
    });
    child.on("error", reject);
  });
}

export function createFlyApp(instanceId: string, appName: string): void {
  runFly(["apps", "create", appName, "--org", FLY_ORG, "-y"]);
}

export function createVolume(appName: string): void {
  runFly([
    "volumes",
    "create",
    "openclaw_data",
    "--size",
    "1",
    "--region",
    FLY_REGION,
    "-a",
    appName,
    "-y",
  ]);
}

export function setSecrets(appName: string, gatewayToken: string): void {
  runFly(["secrets", "set", `OPENCLAW_GATEWAY_TOKEN=${gatewayToken}`, "-a", appName]);
}

function getRepoRoot(): string {
  const raw = process.env.OPENCLAW_REPO_ROOT ?? "";
  const repoRoot = raw.trim();
  if (!repoRoot) {
    throw new Error(
      "OPENCLAW_REPO_ROOT is not set. Add it to .env pointing to the OpenClaw repo root (the folder that contains Dockerfile and fly.toml). Use quotes if the path has spaces, e.g. OPENCLAW_REPO_ROOT=\"/path/to/openclaw-main 2\""
    );
  }
  if (!fs.existsSync(repoRoot)) {
    throw new Error(
      `OPENCLAW_REPO_ROOT path does not exist: ${repoRoot}. Check that the path in .env is correct and the folder exists.`
    );
  }
  const dockerfile = path.join(repoRoot, "Dockerfile");
  const flyToml = path.join(repoRoot, "fly.toml");
  if (!fs.existsSync(dockerfile) || !fs.existsSync(flyToml)) {
    throw new Error(
      `OPENCLAW_REPO_ROOT must be the OpenClaw repo root. Found folder but Dockerfile or fly.toml is missing in: ${repoRoot}`
    );
  }
  return repoRoot;
}

export async function deployOpenClaw(appName: string): Promise<void> {
  const repoRoot = getRepoRoot();
  const tomlPath = path.join(repoRoot, `fly.aiai-${appName}.toml`);
  const tomlContent = buildFlyToml(appName, FLY_REGION);
  fs.writeFileSync(tomlPath, tomlContent, "utf-8");
  try {
    await runFlyAsync(["deploy", "-c", path.basename(tomlPath), "-y"], {
      cwd: repoRoot,
    });
  } finally {
    try {
      fs.unlinkSync(tomlPath);
    } catch {
      // ignore
    }
  }
}

export function runProvisionInBackground(instanceId: string): void {
  const inst = getInstance(instanceId);
  if (!inst || inst.status !== "deploying") return;

  (async () => {
    try {
      await deployOpenClaw(inst.flyAppName);
      updateInstanceStatus(instanceId, "ready");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      updateInstanceStatus(instanceId, "error", message);
    }
  })();
}
