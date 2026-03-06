import { NextResponse } from "next/server";
import {
  generateGatewayToken,
  generateInstanceId,
  saveInstance,
  updateInstanceStatus,
} from "@/lib/instance-store";
import {
  createFlyApp,
  createVolume,
  setSecrets,
  runProvisionInBackground,
} from "@/lib/fly-provision";

const FLY_API_TOKEN = process.env.FLY_API_TOKEN;

export async function POST() {
  if (!FLY_API_TOKEN) {
    return NextResponse.json(
      { error: "Cloud provisioning is not configured (missing FLY_API_TOKEN)." },
      { status: 503 }
    );
  }

  const instanceId = generateInstanceId();
  const gatewayToken = generateGatewayToken();
  const appName = `aiai-${instanceId}`;

  const instance = {
    instanceId,
    flyAppName: appName,
    gatewayToken,
    region: process.env.FLY_REGION ?? "iad",
    status: "creating_app" as const,
    createdAt: Date.now(),
  };
  saveInstance(instance);

  try {
    createFlyApp(instanceId, appName);
    updateInstanceStatus(instanceId, "deploying");

    createVolume(appName);
    setSecrets(appName, gatewayToken);

    runProvisionInBackground(instanceId);

    return NextResponse.json({ instanceId });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    updateInstanceStatus(instanceId, "error", message);
    return NextResponse.json(
      { error: "Failed to start provisioning.", detail: message },
      { status: 500 }
    );
  }
}
