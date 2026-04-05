# Case Study: Netflix Recommendation System

## 1. Business Problem

Netflix has 260M+ subscribers across 190 countries. Each subscriber sees a homepage populated entirely by recommendations. Netflix's internal research shows that **80% of content watched on Netflix is discovered through recommendations**, not search. A bad recommendation system means users spend 90+ seconds browsing, fail to find something they want, and churn.

**The core metric:** Reduce "time to play" below 60 seconds. Every second of reduction correlates to measurable churn reduction.

**Business metrics to optimize:**
- Play rate (% of homepage impressions that result in plays)
- Retention (does the user return next week?)
- Hours streamed per subscriber per month
- Cancellation rate from "nothing to watch" churn

---

## 2. Scale Assumptions

| Metric | Value |
|--------|-------|
| Monthly Active Users | 260M |
| Daily Active Users | ~130M |
| Concurrent users (peak) | ~25M |
| Content catalog | ~17,000 titles (varies by region) |
| Homepage impressions served/day | ~1.3B |
| Countries | 190 |
| Personalization models in production | 1,000+ |
| Recommendation requests/second (peak) | ~500K RPS |

---

## 3. Functional Requirements

- Every user sees a personalized homepage on every visit
- Homepage rows are ranked by relevance (e.g., "Because you watched Stranger Things", "Trending Now", "Top Picks for [User]")
- Each row contains 10–75 items, ordered by relevance
- Artwork (thumbnails) are personalized per user
- Recommendations update daily at minimum; some rows update in near-real-time (trending)
- Cold start: New users get sensible recommendations immediately
- Works offline: Precomputed recommendations cached at device level

---

## 4. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| Homepage load latency (P99) | < 100ms |
| Recommendation freshness | Daily for most, hourly for trending |
| Availability | 99.99% (Netflix can't go down on Friday night) |
| Personalization coverage | 100% of users (no fallback to global popular) |
| Model update frequency | Daily batch + continuous for A/B experiments |
| Explainability | Every row must have a human-readable reason ("Because you watched X") |

---

## 5. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         NETFLIX CLIENT                               │
│         (Smart TV, Mobile, Web, Roku, PlayStation)                   │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ HTTPS
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    API GATEWAY / ZUUL                                 │
│         (Auth, Rate Limiting, Request Routing)                       │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  RECOMMENDATION ORCHESTRATION SERVICE                 │
│      (Assembles homepage rows from multiple ranking services)        │
└────┬─────────────┬──────────────┬─────────────────┬─────────────────┘
     │             │              │                 │
     ▼             ▼              ▼                 ▼
┌─────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐
│Personalized│  │Trending  │  │Continue  │  │  Because-You-   │
│ Rankings  │  │  Now     │  │ Watching │  │  Watched Rows   │
│ Service  │  │ Service  │  │ Service  │  │  Service        │
└────┬─────┘  └──────────┘  └──────────┘  └──────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    RANKING MODELS (Offline Pre-computed)              │
│   ┌──────────────┐  ┌──────────────┐  ┌─────────────────────────┐  │
│   │  Collaborative│  │ Content-Based│  │  Context-Aware Ranking  │  │
│   │  Filtering    │  │  Filtering   │  │  (time of day, device)  │  │
│   └──────────────┘  └──────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    FEATURE STORE (Hollow)                            │
│   User features | Item features | Context features | Social signals  │
└─────────────────────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────┐    ┌──────────────────────────────────────┐
│  Cassandra           │    │  S3 / Hive Data Lake                 │
│  (User profiles,     │    │  (Training data, logs, user history) │
│   watch history,     │    │                                      │
│   precomputed recs)  │    │                                      │
└──────────────────────┘    └──────────────────────────────────────┘
```

---

## 6. Component Breakdown

### API Gateway (Zuul)
Netflix's open-source gateway handles authentication, request routing, and rate limiting. Each request carries a user token that maps to a member ID used throughout the system.

### Recommendation Orchestration Service
The "conductor" that assembles a homepage from multiple specialized ranking services. It knows which rows to show (this changes per user segment and experiment), calls each row service in parallel, and assembles the final response. Budget: <50ms for all parallel calls.

### Candidate Generation (Two-Tower Model)
A neural network with two towers: one encodes the user into a 256-dimensional embedding, the other encodes each title. The dot product of user embedding × item embedding = relevance score. Run daily for all 130M active users against 17K items. Top-500 candidates per user are stored in Cassandra.

### Ranking Model
Takes the 500 candidates and applies a more expensive gradient-boosted tree + neural ranking model. Features include: watch history, time of day, device type, day of week, friend activity (if available), content similarity, recency of release. Outputs a scored list.

### Artwork Personalization
A separate model selects which thumbnail (out of ~20 per title) to show each user. A user who watches a lot of comedy gets the funny thumbnail; a drama watcher gets the dramatic thumbnail. Netflix's research shows this increases click-through by 20–30%.

### Feature Store (Hollow + Cassandra)
Netflix's **Hollow** library syncs in-memory read-only datasets to all serving nodes. This powers near-instantaneous lookups of user profiles, item metadata, and precomputed features without a database round-trip during serving. Cassandra stores the durable record.

### Offline Training Pipeline
- **Spark jobs** compute user-item interaction matrices nightly
- **TensorFlow / PyTorch** trains ranking models on AWS EC2 spot instances
- **Metaflow** (Netflix's open-source ML workflow tool) orchestrates the training DAG
- Models are versioned and pushed to the serving fleet via Netflix's model registry

---

## 7. Data Flow

### Offline Path (runs nightly)
```
1. Kafka event stream → S3 Data Lake
   (every play, pause, search, scroll, hover is logged)

2. Spark batch job → Compute user-item interaction matrix
   (30-day rolling window of engagement signals)

3. Model training jobs → Train two-tower + ranking models
   (Metaflow orchestration, EC2 spot instances, ~6 hours)

4. Candidate generation → For all 130M active users, compute top-500 candidates
   (Stored in Cassandra: user_id → [item_id, score])

5. Artwork model → For each user × item pair, select best thumbnail
   (Stored in S3, referenced by CDN URL)
```

### Online Path (per homepage request)
```
1. Client requests homepage → API Gateway → Orchestration Service

2. Orchestration Service fires parallel requests to:
   - Personalized Rankings Service (reads precomputed from Cassandra)
   - Trending Now Service (reads from Redis, updated hourly)
   - Continue Watching Service (reads from Cassandra watch history)
   - Because-You-Watched Service (reads precomputed similarity from Cassandra)

3. Each row returns ordered list of (item_id, artwork_url)

4. Orchestration Service assembles homepage JSON and returns to client

5. Client renders homepage (images load from CDN)
```

---

## 8. Tradeoffs

### Precomputed vs. Real-time Recommendations
**Decision:** Netflix primarily uses precomputed recommendations refreshed daily/hourly.

**Why not real-time?**
- 260M users × 17K items = 4.4T pairs to score. Real-time is impossible at this scale.
- Most user preferences are stable over days. A "romantic comedy" preference doesn't change hour to hour.

**When they use real-time:**
- Continue Watching (must be real-time — you just paused something)
- Trending Now (updated hourly via streaming aggregations)

### Collaborative Filtering vs. Content-Based
**Decision:** Hybrid — collaborative filtering for personalization, content-based for cold start and similarity rows.

Pure collaborative filtering fails for new users (cold start) and new titles (no interaction history). Content-based uses title metadata (genre, language, cast, director) to bootstrap.

### Push vs. Pull for Candidate Generation
**Decision:** Push model — candidates are precomputed and pushed to Cassandra per user.

At 130M DAU × <100ms latency requirement, pulling from a model at request time is infeasible. Precomputation decouples the expensive inference from the latency-sensitive serving path.

---

## 9. Bottlenecks and Failure Modes

### Bottleneck 1: Cassandra Read Hotspots
When a new episode of a massive show drops (Stranger Things Season 5), millions of users suddenly become "active" and their recommendations change. Read traffic spikes on Cassandra.
- **Mitigation:** Read-through cache (EVCache/memcached), pre-warming for known release events

### Bottleneck 2: Model Training Time
The full offline pipeline takes ~6 hours. If there's a data quality issue at hour 5, the entire pipeline fails and the model is stale.
- **Mitigation:** Incremental checkpoints, Metaflow retry logic, shadow mode comparison

### Bottleneck 3: Cold Start for New Users
A brand-new subscriber has no interaction history. Collaborative filtering returns nothing useful.
- **Mitigation:** Onboarding flow asks 3 genre preferences. Content-based model provides initial recommendations. First-week behavior is used to bootstrap collaborative filtering.

### Failure Mode: Model Feedback Loop
If the recommendation model only shows content that users already engage with, it creates a filter bubble. Users stop discovering new genres, engagement drops over time.
- **Mitigation:** Diversity constraints in the ranking layer (no more than 3 titles from the same genre in top row), exploration budget (10% of slots are "exploration" picks)

---

## 10. Scaling Strategy

### Current Scale (260M users)
- **Cassandra cluster:** 5,000+ nodes globally, 3x replication factor
- **EVCache (Netflix's Memcached):** 300K+ instances, trillion operations/day
- **EC2 training fleet:** Thousands of spot instances for daily training
- **CDN (Open Connect):** Netflix's own CDN — 17,000+ servers in ISP data centers worldwide

### Scaling to 1B Users (10x growth)
1. **Shard by geography** — Indian users' preferences are different from US users. Train regional models. Reduces the user-item matrix size per model.
2. **Tiered candidate generation** — Cheap approximate nearest neighbor (ANN) for initial retrieval, expensive ranking only for top 100 candidates.
3. **Edge precomputation** — For highly predictable users (same 10 shows they always watch), cache recommendations at the CDN edge, not just at the origin.
4. **Model distillation** — Compress large ranking models into smaller models that run 5x faster with <2% quality degradation.
