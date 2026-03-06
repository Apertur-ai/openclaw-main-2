"use client";

import Link from "next/link";

export default function EntryPage() {
  return (
    <div className="container">
      <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>
        AiAi – Ai Agent Instance
      </h1>
      <p style={{ color: "#94a3b8", marginBottom: "2rem" }}>
        Run OpenClaw in the cloud or on your computer.
      </p>

      <div className="card">
        <h2 style={{ fontSize: "1.125rem", marginBottom: "0.5rem" }}>
          Choose your mode
        </h2>
        <p style={{ color: "#94a3b8", marginBottom: "1.5rem", fontSize: "0.9375rem" }}>
          We’ll set up an OpenClaw agent instance for you.
        </p>

        <Link href="/cloud" className="btn btn-primary" style={{ marginRight: "0.75rem", marginBottom: "0.75rem" }}>
          Cloud mode
        </Link>
        <Link href="/local" className="btn btn-secondary">
          Local mode
        </Link>
      </div>

      <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
        Cloud: we create and host your instance on Fly.io. Local: you run
        OpenClaw on your own machine.
      </p>
    </div>
  );
}
