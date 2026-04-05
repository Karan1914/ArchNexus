# Section 3 — Technical Architecture

## Design Philosophy

ArchitectIQ is built on three non-negotiable constraints:

1. **Sub-100ms response times** — learners are in a flow state; any latency breaks it
2. **99.9% availability** — a broken app during interview prep season is unacceptable
3. **Cost-efficient scaling** — we need to serve millions of users without burning cash before profitability

The architecture mirrors what we teach. Every engineering decision is documented and explainable. If a candidate asks "how does ArchitectIQ handle 10M concurrent users?" we should be able to walk them through the exact system they're using.

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENTS                              │
│   Web App (React)    iOS App    Android App    API (B2B)   │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS
                    ┌──────▼──────┐
                    │  Cloudflare  │  (CDN, DDoS, TLS)
                    └──────┬──────┘
                           │
              ┌────────────▼────────────┐
              │      API Gateway        │  (rate limiting, auth, routing)
              │    (Kong / AWS APIGW)   │
              └────────────┬────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   ┌────▼────┐       ┌─────▼────┐      ┌─────▼────┐
   │  Core   │       │  Content │      │    AI    │
   │  API    │       │  Service │      │  Service │
   │         │       │          │      │          │
   └────┬────┘       └─────┬────┘      └─────┬────┘
        │                  │                  │
   ┌────▼────────────────────────────────┐    │
   │              Data Layer             │    │
   │  PostgreSQL │ Redis │ S3 │ Pinecone │    │
   └─────────────────────────────────────┘    │
                                              │
                                   ┌──────────▼─────────┐
                                   │   LLM Providers    │
                                   │ (Anthropic / OpenAI)│
                                   └────────────────────┘
```

---

## Service Decomposition

### 1. Core API Service
**Responsibility:** User state, progress tracking, XP, streaks, authentication

**Tech stack:**
- Runtime: Node.js (TypeScript) — fast I/O, large ecosystem, team familiarity
- Framework: Fastify — 2x throughput vs Express for JSON API workloads
- Auth: Clerk (managed auth) — handles OAuth, JWT, MFA without building it ourselves
- Database: PostgreSQL (primary) — ACID transactions for XP/streak writes
- Cache: Redis — session state, leaderboard, streak status

**Key endpoints:**
```
POST /auth/login
GET  /users/{id}/progress
POST /users/{id}/xp          # transactional XP write
GET  /users/{id}/streak
GET  /leaderboard?type=global&period=weekly
POST /users/{id}/streak-shield/use
```

**Why PostgreSQL for XP/streaks:** These are financial-grade writes. A user earning 200 XP from a boss challenge must be credited exactly once. PostgreSQL's transactional guarantees prevent double-crediting and ensure streak updates are atomic.

---

### 2. Content Service
**Responsibility:** Serving lessons, problems, case studies, quiz questions; managing the content graph

**Tech stack:**
- Runtime: Python (FastAPI) — content processing is Python-native, integrates with ML tooling
- Content storage: S3 (Markdown + JSON) + PostgreSQL (metadata, indices)
- Search: Algolia — sub-50ms full-text search across 10,000+ content items
- CDN: Cloudflare R2 for static assets (diagrams, illustrations)

**Content graph schema:**
```sql
content_items (
  id UUID PRIMARY KEY,
  type ENUM('lesson', 'problem', 'case_study', 'quiz_question', 'exercise'),
  track ENUM('system_design', 'ml_system_design', 'genai'),
  level ENUM('beginner', 'intermediate', 'advanced', 'expert'),
  concept_tags TEXT[],       -- ['consistent_hashing', 'caching', 'redis']
  prerequisites UUID[],      -- other content items to complete first
  estimated_minutes INT,
  xp_reward INT,
  content_url TEXT,          -- S3 path to Markdown/JSON blob
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)

user_content_progress (
  user_id UUID,
  content_id UUID,
  status ENUM('not_started', 'in_progress', 'completed'),
  score FLOAT,               -- quiz scores, 0-1
  attempts INT,
  last_seen_at TIMESTAMPTZ,
  time_spent_seconds INT,
  PRIMARY KEY (user_id, content_id)
)
```

**Spaced repetition engine:**
```python
def get_daily_content(user_id: str) -> DailyPlan:
    progress = get_user_progress(user_id)
    
    # SM-2 algorithm: items due for review
    due_for_review = [
        item for item in progress.seen_items
        if item.next_review_date <= today
        and item.recall_score < 0.7
    ]
    
    # New content from current position in learning path
    next_in_path = get_next_concepts(
        user_id,
        track=progress.active_track,
        level=progress.current_level
    )
    
    return DailyPlan(
        concept=select_with_weights(next_in_path, due_for_review, ratio=0.7),
        architecture_breakdown=get_case_study_component(progress),
        system_design_problem=sample_problem(progress, type='system_design'),
        ml_problem=sample_problem(progress, type='ml_system'),
        quiz=build_quiz(today_concept, due_for_review)
    )
```

---

### 3. AI Service
**Responsibility:** Real-time architecture critique, problem generation, hint delivery, AI tutor chat

**Tech stack:**
- Runtime: Python (FastAPI) with async streaming
- LLM: Anthropic Claude (primary) — best instruction following for structured feedback
- Fallback: OpenAI GPT-4o — automatic failover if Anthropic API is degraded
- Vector DB: Pinecone — semantic search over 10,000+ reference solutions and case studies
- Prompt cache: Redis — cache structured prompts that don't change (system prompts, rubrics)

**Streaming architecture:**
```
Client                AI Service              Anthropic API
  │                      │                        │
  │──POST /evaluate──────▶                        │
  │                      │──stream request────────▶
  │◀──SSE stream begins──│                        │
  │◀──token 1────────────│◀──token 1──────────────│
  │◀──token 2────────────│◀──token 2──────────────│
  │◀──[DONE]─────────────│◀──[DONE]───────────────│
  │                      │──save to DB────────────▶
```

**Why streaming matters:** Users submit architecture answers and expect feedback to begin appearing immediately — not after a 5-second wait. Streaming cuts perceived latency from ~5s to ~500ms (first token).

---

## Database Architecture

### PostgreSQL Schema (Core)

```sql
-- Users and Auth
users (id, email, created_at, plan_tier, referral_code)
user_profiles (user_id, display_name, company, role, timezone)
subscriptions (user_id, stripe_customer_id, plan, status, current_period_end)

-- Progress and XP
xp_ledger (id, user_id, amount, source, content_id, created_at)
  -- append-only ledger; user XP = SUM(amount) WHERE user_id = ?
streaks (user_id, current_streak, longest_streak, last_activity_date, shields_remaining)
badges (id, user_id, badge_type, earned_at)

-- Content Progress
user_content_progress (user_id, content_id, status, score, attempts, last_seen_at)

-- Leaderboards (materialized)
leaderboard_snapshots (period, type, user_id, xp, rank, created_at)
  -- Refreshed every 15 minutes via background job
```

**Why an XP ledger (not a counter):**
- A `user_xp` INT column that gets incremented is prone to race conditions and bugs
- An append-only ledger is auditable: "where did this user's 45,000 XP come from?"
- Rollbacks are trivial: delete ledger rows, don't try to reverse-engineer delta
- This is exactly how Stripe, Square, and every financial system works

---

### Redis Keyspace

| Key Pattern | Type | TTL | Purpose |
|-------------|------|-----|---------|
| `session:{token}` | Hash | 24h | User session data |
| `streak:{user_id}` | Hash | 48h | Current streak state (avoid DB reads) |
| `leaderboard:global:weekly` | Sorted Set | 15min | Weekly XP leaderboard |
| `leaderboard:track:{track}:weekly` | Sorted Set | 15min | Per-track leaderboard |
| `rate_limit:{user_id}:{endpoint}` | Counter | 1min | API rate limiting |
| `ai_queue:{user_id}` | List | 5min | AI evaluation request queue |
| `quiz_cache:{content_id}` | String | 1hr | Cached quiz JSON |
| `prompt_cache:{hash}` | String | 24h | Cached AI system prompts |

---

## Infrastructure

### Cloud: AWS

| Service | Component | Why |
|---------|-----------|-----|
| ECS Fargate | All microservices | No server management, auto-scales per service |
| RDS Aurora PostgreSQL | Primary database | Multi-AZ, read replicas, point-in-time recovery |
| ElastiCache Redis | Caching layer | Managed, Cluster mode for sharding |
| S3 | Content storage | Infinite scale, $0.023/GB, native to everything |
| CloudFront | Static assets | Global CDN, edge caching |
| SQS | Async job queue | Decouple AI evaluation from API response |
| Lambda | Background jobs | XP calculation, leaderboard refresh, email sends |

### Deployment

**CI/CD Pipeline (GitHub Actions → ECR → ECS):**
```
push to main
  → unit tests + integration tests
  → build Docker images
  → push to ECR
  → deploy to staging
  → smoke tests
  → deploy to production (blue/green, 0-downtime)
  → rollback if error rate >0.1% in 5 minutes
```

**Per-service scaling policy:**
- Core API: Scale at 70% CPU, min 2 tasks, max 50 tasks
- Content Service: Scale at 60% CPU, min 1 task, max 20 tasks (cache-heavy, scales less)
- AI Service: Scale at queue depth >10, min 1 task, max 30 tasks (LLM I/O bound)

---

## Mobile Architecture

**Tech:** React Native (shared codebase, iOS + Android)

**Why React Native over native:**
- 90% code share between iOS and Android
- Web engineers can contribute to mobile
- Expo managed workflow for fast iteration
- Trade-off: 5-10% performance penalty vs. native — acceptable for a content app

**Offline support:**
- Daily training content pre-fetched and cached locally (SQLite on device)
- Users can complete a daily session with no network connection
- Streak credit syncs on next connection
- Content updates pushed on app open via background fetch

---

## Performance Targets

| Endpoint | P50 | P99 | Notes |
|----------|-----|-----|-------|
| `GET /daily-training` | 20ms | 80ms | Mostly cache hits |
| `GET /content/{id}` | 10ms | 40ms | S3 + CDN |
| `POST /quiz/submit` | 30ms | 100ms | DB write + XP calculation |
| `POST /ai/evaluate` | 500ms | 2s | First token latency (streaming) |
| `GET /leaderboard` | 5ms | 20ms | Redis sorted set |
| `POST /auth/login` | 50ms | 200ms | Clerk + DB lookup |

---

## Observability Stack

**Metrics:** Datadog — CPU, memory, request rate, error rate, latency percentiles per service

**Tracing:** Datadog APM — distributed tracing across Core API → AI Service → Anthropic

**Logging:** Structured JSON logs → Datadog Logs — searchable, alertable

**Error tracking:** Sentry — stack traces, user context, release tracking

**Uptime monitoring:** Datadog Synthetics — synthetic checks every 60 seconds from 5 regions

**Alerting thresholds:**
```
P99 latency >500ms for Core API → PagerDuty (warn)
P99 latency >2s for Core API → PagerDuty (critical)
Error rate >0.5% → PagerDuty (warn)
Error rate >2% → PagerDuty (critical)
Streak write failures >0 → PagerDuty (critical) — users must not lose streaks
AI Service queue depth >50 → scale trigger
```

---

## Security

**Authentication:** Clerk — OAuth2 (Google, GitHub, LinkedIn), JWT, MFA
**Authorization:** Row-level security in PostgreSQL for multi-tenant queries
**API security:** API keys (HMAC-signed), rate limiting at gateway layer
**Data encryption:** AES-256 at rest (RDS, S3), TLS 1.3 in transit
**PII handling:** User emails hashed in logs; no PII in error tracking
**Dependency scanning:** Dependabot + Snyk in CI pipeline
**Penetration testing:** Annual third-party pentest before SOC 2 audit

---

## Disaster Recovery

**RPO (Recovery Point Objective):** 1 hour — RDS automated backups every hour
**RTO (Recovery Target Objective):** 15 minutes — blue/green deploy allows fast rollback

**Failure scenarios:**
| Failure | Impact | Mitigation |
|---------|--------|-----------|
| Single AZ down | ~0 — Multi-AZ RDS and ECS | Auto-failover in <60s |
| Redis failure | Degraded — slower responses | App falls back to DB reads |
| Anthropic API down | AI features unavailable | Failover to OpenAI; AI features grayed out in UI |
| S3 unavailable | Content unavailable | CDN serves cached content for ~24h |
| Full region failure | Site down | Runbook: restore from backup in us-west-2 |

---

## Cost Model (at Scale)

**At 100K active users:**

| Component | Monthly Cost |
|-----------|-------------|
| ECS Fargate (3 services) | $1,200 |
| RDS Aurora (Multi-AZ) | $800 |
| ElastiCache Redis | $200 |
| CloudFront + S3 | $150 |
| Anthropic API (AI evals) | $3,000 |
| Datadog | $500 |
| Miscellaneous | $350 |
| **Total** | **~$6,200/month** |

**Unit economics:** $6,200 / 100,000 users = **$0.062/user/month**
At $29/month average revenue: **98% gross margin on infrastructure**

The dominant cost is the AI Service (Anthropic API). This is managed via:
- Prompt caching (40% cost reduction on system prompts)
- Response caching for identical inputs (quiz evaluations)
- Model tiering: use Claude Haiku for simple evaluations, Claude Sonnet for deep critiques
