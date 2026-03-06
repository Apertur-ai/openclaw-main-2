/**
 * Build minimal openclaw.json from setup form data.
 * Shape matches what the OpenClaw gateway expects (see docs/install/fly.md).
 */

export type SetupFormData = {
  provider: "anthropic" | "openai";
  apiKey: string;
  gatewayToken: string;
  /** Control UI origin to allow (e.g. https://app-name.fly.dev). Required for bind=lan so the gateway accepts requests from that origin. */
  controlUiOrigin?: string;
};

export function buildOpenClawConfig(form: SetupFormData): Record<string, unknown> {
  const isAnthropic = form.provider === "anthropic";
  const primary = isAnthropic
    ? "anthropic/claude-sonnet-4-20250514"
    : "openai/gpt-4o";
  const fallbacks = isAnthropic
    ? ["anthropic/claude-3-5-haiku-latest"]
    : ["openai/gpt-4o-mini"];
  const authProfileKey = isAnthropic ? "anthropic:default" : "openai:default";
  const providerId = isAnthropic ? "anthropic" : "openai";

  const gateway: Record<string, unknown> = {
    mode: "local",
    bind: "lan",
    auth: { mode: "token", token: form.gatewayToken },
  };
  if (form.controlUiOrigin?.trim()) {
    gateway.controlUi = {
      allowedOrigins: [form.controlUiOrigin.trim()],
      // Cloud deployments: token-only access without device pairing approval.
      dangerouslyDisableDeviceAuth: true,
    };
  }

  return {
    agents: {
      defaults: {
        model: {
          primary,
          fallbacks,
        },
        maxConcurrent: 4,
      },
      list: [{ id: "main", default: true }],
    },
    auth: {
      profiles: {
        [authProfileKey]: { mode: "token", provider: providerId },
      },
    },
    bindings: [{ agentId: "main", match: { channel: "webchat" } }],
    gateway,
    meta: {
      lastTouchedVersion: "2026.3.3",
    },
  };
}
