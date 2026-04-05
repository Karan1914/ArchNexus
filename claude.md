# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project: ArchitectIQ

This repository is the product planning and content workspace for **ArchitectIQ** — a system design learning platform ("Duolingo for engineers"). It targets engineers preparing for Staff+ interviews at FAANG companies, covering three tracks: System Design, ML System Design, and GenAI Architecture.

Planning documents live in `Deliverables/`. The full application lives in `app/`.

## Repository Structure

| Path | Purpose |
|------|---------|
| `app/` | Full application code (4 services + Docker Compose) |
| `app/core-api/` | Node.js/TypeScript/Fastify — auth, XP ledger, streaks, leaderboard |
| `app/content-service/` | Python/FastAPI — content delivery, SM-2 spaced repetition, daily plans |
| `app/ai-service/` | Python/FastAPI — Claude evaluation (SSE streaming), hints, RAG |
| `app/web/` | React/Vite/TypeScript — frontend (Dashboard, Learn, AI Tutor, Leaderboard) |
| `app/docker-compose.yml` | Local dev infrastructure (PostgreSQL + Redis + all services) |
| `app/.env.example` | All required env vars with descriptions |
| `tools/seed_content.py` | Parse `Deliverables/` and seed PostgreSQL `content_items` table |
| `tools/generate_embeddings.py` | Embed all content and upsert to Pinecone |
| `workflows/local_dev_setup.md` | How to run the full stack locally (start here) |
| `workflows/add_content.md` | How to add new lessons, case studies, and quiz questions |
| `workflows/ai_evaluation_testing.md` | How to calibrate and test the AI evaluator |
| `Deliverables/` | Product planning docs and source content (seeded into DB via tools) |
| `.env` | API keys — the only place secrets live |

## Running Locally

See `workflows/local_dev_setup.md` for full instructions. Quick start:
```bash
cd app && docker compose up postgres redis -d
python tools/seed_content.py          # seed DB from Deliverables/
cd core-api && npm run dev            # :3001
cd content-service && uvicorn app.main:app --reload --port 3002
cd ai-service && uvicorn app.main:app --reload --port 3003
cd web && npm run dev                 # :5173 (preview URL)
```

## Dev Commands

**core-api** (Node.js/TypeScript):
```bash
cd app/core-api
npm run dev        # tsx watch (hot reload)
npm run build      # tsc compile to dist/
npm run lint       # eslint src --ext .ts
npm run db:migrate # run DB migrations
```

**web** (React/Vite):
```bash
cd app/web
npm run dev        # Vite dev server :5173
npm run build      # tsc + vite build
npm run lint       # eslint src --ext ts,tsx
```

**Python services** (content-service / ai-service):
```bash
uvicorn app.main:app --reload --port 3002   # content-service
uvicorn app.main:app --reload --port 3003   # ai-service
```

**Full stack via Docker Compose** (all services including web):
```bash
cd app && docker compose up --build
```

## Frontend Proxy Architecture

The Vite dev server (`web/vite.config.ts`) proxies all API calls so the frontend only needs one origin in dev:
- `/api/core/*` → `http://localhost:3001` (strips prefix)
- `/api/content/*` → `http://localhost:3002` (strips prefix)
- `/api/ai/*` → `http://localhost:3003` (strips prefix)

Frontend uses three axios instances (`web/src/lib/api.ts`: `coreApi`, `contentApi`, `aiApi`). Auth token is a Clerk JWT synced every 55s via `AuthSync` in `App.tsx` and attached as `Authorization: Bearer` to all three clients.

## Key Implementation Details

**XP Ledger** (`core-api/src/db/schema.sql`): Append-only — never update rows. Total XP is always `SUM(amount)`. This prevents double-crediting race conditions.

**Spaced Repetition** (`content-service/app/services/spaced_repetition.py`): SM-2 algorithm. Each quiz submission updates `easiness_factor`, `interval_days`, `next_review_date` in `user_content_progress`.

**AI Evaluation** (`ai-service/app/routes/evaluate.py`): SSE streaming via `StreamingResponse`. Evaluation prompt is in `ai-service/app/prompts/evaluation_prompt.py` — edit the rubric there. Temperature is always 0 for deterministic scoring.

**Free tier gate**: 3 lifetime AI evaluations. Enforced in `ai-service/app/routes/evaluate.py`. Returns HTTP 402 with `error: "free_limit_reached"`.

**DB schema**: Auto-applied via Docker Compose — `schema.sql` is mounted as `docker-entrypoint-initdb.d/01_schema.sql`. For local non-Docker changes, run `npm run db:migrate` in `core-api/`.

**Content body**: In dev, `content_body` (inline Markdown) is used. In prod, `content_url` points to an S3 path.

**Leaderboard** (`core-api/src/services/leaderboard.service.ts`): Redis sorted sets (`ZINCRBY`/`ZREVRANGEBYSCORE`). Three scopes: global, per-track. Three periods: daily, weekly, all_time.

## Content Architecture

The platform has **3 learning tracks**, each with **4 levels** (Beginner → Intermediate → Advanced → Expert):
- **Track 1:** System Design (URL shorteners → distributed databases → global-scale systems)
- **Track 2:** ML System Design (recommendation engines → fraud detection → real-time ML serving)
- **Track 3:** GenAI Architecture (RAG systems → LLM agents → AI search)

The planned technical stack for the app itself:
- **Core API:** Node.js/TypeScript + Fastify, PostgreSQL (XP/streaks), Redis (sessions/leaderboard)
- **Content Service:** Python/FastAPI, S3 (Markdown content), Algolia (search), Cloudflare R2 (static assets)
- **AI Service:** Python/FastAPI, Anthropic Claude (primary), OpenAI GPT-4o (fallback), Pinecone (vector search), SSE streaming
- **Auth:** Clerk (managed OAuth/JWT/MFA)
- **Infra:** Cloudflare CDN + Kong/AWS API Gateway

## WAT Framework

This project uses the WAT (Workflows, Agents, Tools) architecture when automation is needed:
- **Workflows** (`workflows/`): Markdown SOPs defining what to do and how — do not create or overwrite without asking
- **Tools** (`tools/`): Python scripts for deterministic execution — check here before writing anything new
- **Agent (you):** Read the workflow, run tools in sequence, handle failures, update the workflow with what you learn

**Core principle:** `Deliverables/` is what the user sees and uses. Everything in `tmp/` is disposable.
