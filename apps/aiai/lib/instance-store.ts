/**
 * Instance store for AiAi: in-memory with file persistence so status
 * survives restarts and is visible to all API route invocations.
 */

import * as fs from "fs";
import * as path from "path";

export type InstanceStatus =
  | "creating_app"
  | "deploying"
  | "ready"
  | "error";

export type Instance = {
  instanceId: string;
  flyAppName: string;
  gatewayToken: string;
  region: string;
  status: InstanceStatus;
  errorMessage?: string;
  createdAt: number;
};

const store = new Map<string, Instance>();

function getDataDir(): string {
  const cwd = process.cwd();
  const dir = path.join(cwd, ".data");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function getStorePath(): string {
  return path.join(getDataDir(), "instances.json");
}

export function loadFromFile(): void {
  const p = getStorePath();
  if (!fs.existsSync(p)) return;
  try {
    const raw = fs.readFileSync(p, "utf-8");
    const data = JSON.parse(raw) as Record<string, Instance>;
    store.clear();
    for (const [id, inst] of Object.entries(data)) {
      store.set(id, inst);
    }
  } catch {
    // ignore corrupt or missing file
  }
}

function saveToFile(): void {
  const p = getStorePath();
  const data: Record<string, Instance> = {};
  for (const [id, inst] of store) {
    data[id] = inst;
  }
  fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf-8");
}

export function saveInstance(instance: Instance): void {
  store.set(instance.instanceId, instance);
  saveToFile();
}

export function getInstance(instanceId: string): Instance | undefined {
  if (!store.has(instanceId)) {
    loadFromFile();
  }
  return store.get(instanceId);
}

export function updateInstanceStatus(
  instanceId: string,
  status: InstanceStatus,
  errorMessage?: string
): void {
  if (!store.has(instanceId)) {
    loadFromFile();
  }
  const inst = store.get(instanceId);
  if (inst) {
    inst.status = status;
    if (errorMessage !== undefined) inst.errorMessage = errorMessage;
    saveToFile();
  }
}

export function generateInstanceId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < 12; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

export function generateGatewayToken(): string {
  const bytes = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 32; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
