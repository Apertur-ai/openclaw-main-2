import { NextRequest, NextResponse } from "next/server";
import { getInstance } from "@/lib/instance-store";
import { buildOpenClawConfig } from "@/lib/openclaw-config";
import {
  setApiKeySecret,
  writeConfigToMachine,
  ensureMachineCommand,
  restartMachine,
} from "@/lib/fly-config-write";

export type SetupBody = {
  instanceId: string;
  provider: "anthropic" | "openai";
  apiKey: string;
};

export async function POST(request: NextRequest) {
  let body: SetupBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const { instanceId, provider, apiKey } = body;
  if (!instanceId || !provider || !apiKey?.trim()) {
    return NextResponse.json(
      { error: "instanceId, provider, and apiKey are required" },
      { status: 400 }
    );
  }
  if (provider !== "anthropic" && provider !== "openai") {
    return NextResponse.json(
      { error: "provider must be anthropic or openai" },
      { status: 400 }
    );
  }

  const instance = getInstance(instanceId);
  if (!instance) {
    return NextResponse.json({ error: "Instance not found" }, { status: 404 });
  }
  if (instance.status !== "ready") {
    return NextResponse.json(
      { error: "Instance is not ready yet" },
      { status: 400 }
    );
  }

  const { flyAppName, gatewayToken } = instance;

  try {
    setApiKeySecret(flyAppName, provider, apiKey.trim());

    const controlUiOrigin = `https://${flyAppName}.fly.dev`;
    const config = buildOpenClawConfig({
      provider,
      apiKey: "", // not stored in config; gateway uses env
      gatewayToken,
      controlUiOrigin,
    });
    const configJson = JSON.stringify(config, null, 2);
    await writeConfigToMachine(flyAppName, configJson);

    ensureMachineCommand(flyAppName);
    restartMachine(flyAppName);

    const redirectUrl = `https://${flyAppName}.fly.dev/#token=${encodeURIComponent(gatewayToken)}`;
    return NextResponse.json({ redirectUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "Setup failed.", detail: message },
      { status: 500 }
    );
  }
}
