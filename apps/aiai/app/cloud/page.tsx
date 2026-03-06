"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Status = "idle" | "creating" | "deploying" | "ready" | "error";

export default function CloudPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const [instanceId, setInstanceId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startProvisioning = useCallback(async () => {
    setStatus("creating");
    setErrorMessage(null);
    try {
      const res = await fetch("/api/provision", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.detail
          ? `${data.error ?? "Failed to start"}: ${data.detail}`
          : (data.error ?? "Failed to start");
        setErrorMessage(msg);
        setStatus("error");
        return;
      }
      setInstanceId(data.instanceId);
      setStatus("deploying");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Network error");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (status !== "deploying" || !instanceId) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/provision/status?instanceId=${encodeURIComponent(instanceId)}`
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setErrorMessage(data.error ?? "Instance not found. Please go back and try again.");
          setStatus("error");
          return;
        }
        if (data.status === "ready") {
          setStatus("ready");
          router.push(`/setup?instance=${instanceId}`);
          return;
        }
        if (data.status === "error") {
          setErrorMessage(data.errorMessage ?? "Deploy failed");
          setStatus("error");
        }
      } catch {
        // keep polling
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [status, instanceId, router]);

  return (
    <div className="container">
      <Link href="/" style={{ fontSize: "0.875rem", marginBottom: "1rem", display: "inline-block" }}>
        ← Back
      </Link>
      <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>
        Cloud mode
      </h1>
      <p style={{ color: "#94a3b8", marginBottom: "2rem" }}>
        We’ll create and host your OpenClaw instance on Fly.io.
      </p>

      {status === "idle" && (
        <div className="card">
          <p style={{ marginBottom: "1rem" }}>
            Click below to create your agent instance. This may take a few minutes.
          </p>
          <button className="btn btn-primary" onClick={startProvisioning}>
            Create my instance
          </button>
        </div>
      )}

      {(status === "creating" || status === "deploying") && (
        <div className="card">
          <div className="spinner" />
          <p style={{ textAlign: "center", marginBottom: "0.5rem" }}>
            {status === "creating"
              ? "Creating your app…"
              : "OpenClaw is being installed on your instance…"}
          </p>
          <p style={{ fontSize: "0.875rem", color: "#64748b", textAlign: "center" }}>
            This can take 5–10 minutes. Don’t close this page.
          </p>
          <p style={{ fontSize: "0.8125rem", color: "#64748b", textAlign: "center", marginTop: "0.5rem" }}>
            If an error appears, set OPENCLAW_REPO_ROOT in .env to your OpenClaw repo path.
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="card">
          <div className="error">
            {errorMessage}
          </div>
          <button className="btn btn-primary" onClick={() => { setStatus("idle"); setErrorMessage(null); }}>
            Try again
          </button>
          <Link href="/" className="btn btn-secondary" style={{ marginLeft: "0.5rem" }}>
            Back to start
          </Link>
        </div>
      )}
    </div>
  );
}
