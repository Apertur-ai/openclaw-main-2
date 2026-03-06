/**
 * Write openclaw.json to a Fly machine and restart it.
 * Uses: fly secrets set (for API key), fly ssh console with tee, fly machine restart.
 */

import { execSync, spawn, spawnSync } from "child_process";

function runFly(args: string[], stdin?: string): string {
  const env = { ...process.env };
  if (!env.FLY_API_TOKEN) {
    throw new Error("FLY_API_TOKEN is not set");
  }
  const opts: { encoding: "utf-8"; env: NodeJS.ProcessEnv; input?: string } = {
    encoding: "utf-8",
    env,
  };
  if (stdin !== undefined) opts.input = stdin;
  return execSync(`fly ${args.join(" ")}`, opts).trim();
}

/** Run fly with args as separate argv (no shell); safe for values with special characters. */
function runFlyArgv(argv: string[]): string {
  const env = { ...process.env };
  if (!env.FLY_API_TOKEN) {
    throw new Error("FLY_API_TOKEN is not set");
  }
  const result = spawnSync("fly", argv, { encoding: "utf-8", env });
  if (result.status !== 0) {
    const msg = (result.stderr || result.error?.message || "fly failed").trim();
    throw new Error(msg);
  }
  return (result.stdout ?? "").trim();
}

export function setApiKeySecret(appName: string, provider: "anthropic" | "openai", apiKey: string): void {
  const envVar = provider === "anthropic" ? "ANTHROPIC_API_KEY" : "OPENAI_API_KEY";
  runFlyArgv(["secrets", "set", `${envVar}=${apiKey}`, "-a", appName]);
}

type MachineEntry = { id: string; state?: string };

/** Wait for at least one machine to be started; start a stopped machine if needed. */
function waitForRunningMachine(appName: string, maxWaitMs = 120_000): Promise<void> {
  const pollIntervalMs = 4000;
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      if (Date.now() - start > maxWaitMs) {
        reject(new Error("Timed out waiting for the app VM to start. Run: fly status -a " + appName));
        return;
      }
      let list: string;
      try {
        list = runFly(["machines", "list", "-a", appName, "--json"]);
      } catch (e) {
        setTimeout(poll, pollIntervalMs);
        return;
      }
      let machines: MachineEntry[] = [];
      try {
        machines = JSON.parse(list) as MachineEntry[];
      } catch {
        setTimeout(poll, pollIntervalMs);
        return;
      }
      const started = machines.find((m) => m.state === "started");
      if (started) {
        resolve();
        return;
      }
      const hasStarting = machines.some((m) => m.state === "starting");
      const toStart = machines.find(
        (m) => m.state === "stopped" || m.state === "suspended"
      );
      if (toStart && !hasStarting) {
        try {
          runFly(["machine", "start", toStart.id, "-a", appName]);
        } catch {
          // Ignore: e.g. "machine still active, refusing to start" means it's already starting
        }
      }
      setTimeout(poll, pollIntervalMs);
    };
    poll();
  });
}

export function writeConfigToMachine(appName: string, configJson: string): Promise<void> {
  return waitForRunningMachine(appName).then(() => {
    return new Promise((resolve, reject) => {
      if (!process.env.FLY_API_TOKEN) {
        reject(new Error("FLY_API_TOKEN is not set"));
        return;
      }
      const child = spawn(
        "fly",
        ["ssh", "console", "-a", appName, "-C", "tee /data/openclaw.json"],
        {
          env: process.env,
          stdio: ["pipe", "pipe", "pipe"],
        }
      );
      child.stdin.write(configJson, "utf-8", (err) => {
        if (err) {
          reject(err);
          return;
        }
        child.stdin.end();
      });
      let stderr = "";
      child.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
      });
      child.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`fly ssh exited with code ${code}: ${stderr}`));
      });
      child.on("error", reject);
    });
  });
}

const GATEWAY_CMD =
  "node openclaw.mjs gateway --allow-unconfigured --port 3000 --bind lan";

/** Ensure the machine runs the gateway on port 3000 bound to 0.0.0.0 (required for Fly proxy). */
export function ensureMachineCommand(appName: string): void {
  const list = runFly(["machines", "list", "-a", appName, "--json"]);
  const machines = JSON.parse(list) as Array<{ id: string }>;
  const id = machines[0]?.id;
  if (!id) {
    throw new Error("No machine found for app " + appName);
  }
  runFlyArgv([
    "machine",
    "update",
    id,
    "--command",
    GATEWAY_CMD,
    "-a",
    appName,
    "-y",
  ]);
}

export function restartMachine(appName: string): void {
  const list = runFly(["machines", "list", "-a", appName, "--json"]);
  const machines = JSON.parse(list) as Array<{ id: string }>;
  const id = machines[0]?.id;
  if (!id) {
    throw new Error("No machine found for app " + appName);
  }
  runFly(["machine", "restart", id, "-a", appName]);
}
