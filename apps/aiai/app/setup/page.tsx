"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState, Suspense } from "react";
import Link from "next/link";

type Provider = "anthropic" | "openai";

const STEPS = ["Welcome", "Model & API key", "Finish"];

function SetupWizard() {
  const searchParams = useSearchParams();
  const instanceId = searchParams.get("instance") ?? "";

  const [step, setStep] = useState(0);
  const [provider, setProvider] = useState<Provider>("anthropic");
  const [apiKey, setApiKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!instanceId || !apiKey.trim()) return;
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch("/api/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instanceId,
            provider,
            apiKey: apiKey.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.detail ?? data.error ?? "Setup failed");
          setSubmitting(false);
          return;
        }
        if (data.redirectUrl) {
          window.location.href = data.redirectUrl;
          return;
        }
        setSubmitting(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error");
        setSubmitting(false);
      }
    },
    [instanceId, provider, apiKey]
  );

  if (!instanceId) {
    return (
      <div className="container">
        <div className="card">
          <p className="error">Missing instance. Start from the entry page and choose Cloud mode.</p>
          <Link href="/" className="btn btn-primary">
            Go to start
          </Link>
        </div>
      </div>
    );
  }

  const canProceedFromStep1 = apiKey.trim().length > 0;

  return (
    <div className="container">
      <Link href="/" style={{ fontSize: "0.875rem", marginBottom: "1rem", display: "inline-block" }}>
        ← Back
      </Link>

      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>
          OpenClaw setup
        </h1>
        <p style={{ color: "#94a3b8", marginBottom: "1rem" }}>
          Step {step + 1} of {STEPS.length}
        </p>
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          {STEPS.map((label, i) => (
            <div
              key={label}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                background: i <= step ? "#3b82f6" : "#334155",
              }}
              title={label}
            />
          ))}
        </div>
      </div>

      <div className="card">
        {step === 0 && (
          <>
            <h2 style={{ fontSize: "1.125rem", marginBottom: "0.75rem" }}>
              Your instance is ready
            </h2>
            <p style={{ color: "#94a3b8", marginBottom: "1.5rem" }}>
              OpenClaw is running on your cloud instance. In the next steps you’ll add your model provider and API key so you can start chatting.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setStep(1)}
            >
              Continue
            </button>
          </>
        )}

        {step === 1 && (
          <>
            <h2 style={{ fontSize: "1.125rem", marginBottom: "0.75rem" }}>
              Model provider and API key
            </h2>
            <p style={{ color: "#94a3b8", marginBottom: "1rem" }}>
              Choose your AI provider and enter your API key. Your gateway token is already set.
            </p>
            <div className="form-group">
              <label htmlFor="provider">Provider</label>
              <select
                id="provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value as Provider)}
                disabled={submitting}
              >
                <option value="anthropic">Anthropic (Claude)</option>
                <option value="openai">OpenAI (GPT)</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="apiKey">
                {provider === "anthropic" ? "Anthropic" : "OpenAI"} API key
              </label>
              <input
                id="apiKey"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={provider === "anthropic" ? "sk-ant-..." : "sk-..."}
                disabled={submitting}
                autoComplete="off"
              />
              <p style={{ fontSize: "0.8125rem", color: "#64748b", marginTop: "0.25rem" }}>
                Stored as a Fly secret; not written to config.
              </p>
            </div>
            {error && <div className="error">{error}</div>}
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStep(0)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(2)}
                disabled={!canProceedFromStep1}
              >
                Continue
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <form onSubmit={handleSubmit}>
            <h2 style={{ fontSize: "1.125rem", marginBottom: "0.75rem" }}>
              Review and finish
            </h2>
            <p style={{ color: "#94a3b8", marginBottom: "1rem" }}>
              You’ll use <strong>{provider === "anthropic" ? "Anthropic (Claude)" : "OpenAI (GPT)"}</strong> with your API key. Click below to save and open the OpenClaw chat.
            </p>
            <details style={{ marginBottom: "1rem", fontSize: "0.875rem", color: "#64748b" }}>
              <summary style={{ cursor: "pointer" }}>If the Control UI stays blank after opening</summary>
              <p style={{ marginTop: "0.5rem" }}>
                Run in a terminal (replace <code style={{ background: "#1e293b", padding: "0.125rem 0.25rem", borderRadius: 4 }}>APP_NAME</code> with your Fly app name, e.g. <code style={{ background: "#1e293b", padding: "0.125rem 0.25rem", borderRadius: 4 }}>aiai-xxxxx</code>):
              </p>
              <pre style={{ background: "#0f172a", padding: "0.75rem", borderRadius: 6, overflow: "auto", fontSize: "0.75rem" }}>
{`# 1) Check logs for errors
fly logs -a APP_NAME

# 2) Remove gateway lock (if process crashed) and get machine id
fly ssh console -a APP_NAME --command "rm -f /data/gateway.*.lock"
fly machines list -a APP_NAME

# 3) Set run command and restart (use machine id from step 2)
fly machine update MACHINE_ID --command "node openclaw.mjs gateway --allow-unconfigured --port 3000 --bind lan" -a APP_NAME -y
fly machine restart MACHINE_ID -a APP_NAME`}
              </pre>
              <p style={{ marginTop: "0.5rem" }}>
                Wait ~30s then reload the Control UI URL. If it still fails, <code>fly logs -a APP_NAME</code> will show startup errors.
              </p>
            </details>
            {error && <div className="error">{error}</div>}
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStep(1)}
                disabled={submitting}
              >
                Back
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Saving…" : "Finish and open chat"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense fallback={<div className="container"><p style={{ color: "#94a3b8" }}>Loading…</p></div>}>
      <SetupWizard />
    </Suspense>
  );
}
