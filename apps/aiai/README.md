# AiAi – Ai Agent Instance

AiAi lets users run OpenClaw in **cloud mode** (Fly.io) or **local mode** (their own machine).

## Phase 1 scope

- Entry page: Cloud vs Local.
- Cloud: provision a Fly app + OpenClaw, show loading state, then redirect to setup.
- Setup: form for model provider (Anthropic/OpenAI) and API key; write config to VM and redirect to OpenClaw Control UI (chat).

## Setup

```bash
pnpm install
cp .env.example .env
# Set FLY_API_TOKEN and optionally OPENCLAW_REPO_ROOT (path to OpenClaw repo root for deploy)
```

For **Cloud provisioning** you need:

- **FLY_API_TOKEN** – from [fly.io/user/tokens](https://fly.io/user/tokens).
- **OPENCLAW_REPO_ROOT** – absolute path to the OpenClaw repo root (where `Dockerfile` and `fly.toml` live). Deploy runs `fly deploy` from that directory with a generated config.

Optional:

- **FLY_ORG** – Fly org slug (default: `personal`).
- **FLY_REGION** – e.g. `iad`, `lhr` (default: `iad`).

## Run

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Use port 3001 if the main OpenClaw dev server is on 3000:

```bash
PORT=3001 pnpm dev
```

## Build

```bash
pnpm build
pnpm start
```

## Flow

1. **Entry** (`/`) – User chooses Cloud or Local.
2. **Cloud** (`/cloud`) – Clicks “Create my instance”; backend creates Fly app, volume, secrets, then deploys OpenClaw in the background. Frontend polls until ready, then redirects to `/setup?instance=<id>`.
3. **Setup** (`/setup`) – User selects provider and enters API key; submits; backend sets Fly secret, writes `openclaw.json` to the VM, restarts the machine, returns redirect URL to Control UI with token.
4. **Local** (`/local`) – Copy and link to [Install docs](https://docs.openclaw.ai/install/) and local Control UI URL.
