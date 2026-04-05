# Workflow: Local Dev Setup

## Objective
Get the full ArchitectIQ stack running locally in under 10 minutes.

## Prerequisites
- Docker Desktop installed and running
- Node.js 20+ (`node -v`)
- Python 3.12+ (`python3 --version`)
- API keys for: Clerk, Anthropic (required), Pinecone (optional), Algolia (optional)

---

## Step 1 — Copy and fill `.env`

```bash
cd app/
cp .env.example .env
```

Fill in at minimum:
- `CLERK_SECRET_KEY` and `VITE_CLERK_PUBLISHABLE_KEY` — from [dashboard.clerk.com](https://dashboard.clerk.com)
- `ANTHROPIC_API_KEY` — required for AI service

---

## Step 2 — Start infrastructure (PostgreSQL + Redis)

```bash
cd app/
docker compose up postgres redis -d
```

Wait for both to show `healthy`:
```bash
docker compose ps
```

---

## Step 3 — Seed the database

The schema is applied automatically by Docker (via `docker-entrypoint-initdb.d`).
Then seed content from `Deliverables/`:

```bash
# From repo root
pip install asyncpg python-dotenv
python tools/seed_content.py
```

Expected output: `Inserted: 12  |  Skipped: 0` (or more as content grows).

---

## Step 4 — Start the backend services

Open 3 terminals (or use a process manager like `tmux`):

**Terminal 1 — Core API**
```bash
cd app/core-api
npm install
npm run dev
# Listening on http://localhost:3001
```

**Terminal 2 — Content Service**
```bash
cd app/content-service
pip install -r requirements.txt
uvicorn app.main:app --reload --port 3002
# Listening on http://localhost:3002
```

**Terminal 3 — AI Service**
```bash
cd app/ai-service
pip install -r requirements.txt
uvicorn app.main:app --reload --port 3003
# Listening on http://localhost:3003
```

---

## Step 5 — Start the frontend

```bash
cd app/web
npm install
npm run dev
# Running at http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Step 6 — (Optional) Generate Pinecone embeddings

Only needed for RAG-enhanced AI evaluations. Run after seeding:

```bash
pip install pinecone-client voyageai
python tools/generate_embeddings.py --dry-run  # verify first
python tools/generate_embeddings.py             # actually upsert
```

---

## Verification

| Check | URL | Expected |
|-------|-----|----------|
| Core API | http://localhost:3001/health | `{"status":"ok"}` |
| Content Service | http://localhost:3002/health | `{"status":"ok"}` |
| AI Service | http://localhost:3003/health | `{"status":"ok"}` |
| Frontend | http://localhost:5173 | Sign-in page |

---

## Using Docker Compose for everything

To run all 4 services via Docker (slower to iterate but closer to prod):
```bash
cd app/
docker compose up --build
```

Frontend at **http://localhost:5173**

---

## Common Issues

| Problem | Fix |
|---------|-----|
| `ECONNREFUSED 5432` | PostgreSQL not running — `docker compose up postgres -d` |
| `ECONNREFUSED 6379` | Redis not running — `docker compose up redis -d` |
| Clerk auth loop | Check `VITE_CLERK_PUBLISHABLE_KEY` in `.env` |
| AI eval returns 402 | Free tier limit (3 evals) hit — use a Premium test account |
| Pinecone empty results | Run `generate_embeddings.py` first |
