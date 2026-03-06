"use client";

import Link from "next/link";

const DOCS_INSTALL = "https://docs.openclaw.ai/install/";
const CONTROL_UI_LOCAL = "http://127.0.0.1:18789/";

export default function LocalPage() {
  return (
    <div className="container">
      <Link href="/" style={{ fontSize: "0.875rem", marginBottom: "1rem", display: "inline-block" }}>
        ← Back
      </Link>
      <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>
        Local mode
      </h1>
      <p style={{ color: "#94a3b8", marginBottom: "2rem" }}>
        Run OpenClaw on your own computer.
      </p>

      <div className="card">
        <h2 style={{ fontSize: "1.125rem", marginBottom: "0.75rem" }}>
          Install OpenClaw
        </h2>
        <p style={{ color: "#94a3b8", marginBottom: "1rem" }}>
          Install and run the OpenClaw gateway on your machine. Follow the
          installation guide for your platform (macOS, Linux, or Windows with WSL2).
        </p>
        <a
          href={DOCS_INSTALL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
          style={{ marginBottom: "1rem" }}
        >
          Open installation guide
        </a>

        <h2 style={{ fontSize: "1rem", marginTop: "1.5rem", marginBottom: "0.5rem" }}>
          Open Control UI
        </h2>
        <p style={{ color: "#94a3b8", marginBottom: "0.5rem", fontSize: "0.9375rem" }}>
          If the gateway is already running on this computer, open the chat and
          control UI here:
        </p>
        <a
          href={CONTROL_UI_LOCAL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary"
        >
          Open Control UI (localhost)
        </a>
      </div>
    </div>
  );
}
