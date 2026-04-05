# Case Study: Meta Newsfeed Ranking System

## 1. Business Problem

Meta's Newsfeed (Facebook Feed) is the primary surface where users spend their time. As of 2024, Facebook has 3.1B MAU. The average user has 338 friends and follows 150+ pages. If a user opened their feed chronologically, they would see 1,500+ pieces of content per day. They have time to engage with 300.

The ranking system decides which 300 they see. A bad ranking system means:
- Users see irrelevant content → disengage → spend time on TikTok/Instagram instead
- Advertisers don't reach the right audience → ad revenue falls
- Creators/publishers see zero distribution → leave platform

**The core metric:** Time spent on platform AND meaningful interactions (comments, shares, reactions) — Meta specifically deprioritized passive scroll in favor of "meaningful social interactions."

**Business metrics:**
- Daily Active Users (DAU)
- Time spent per session
- Comment + share rate (weighted higher than likes)
- Ad click-through rate and conversion
- Content creator retention

---

## 2. Scale Assumptions

| Metric | Value |
|--------|-------|
| Monthly Active Users | 3.1B |
| Daily Active Users | 2.1B |
| Feed requests per second (peak) | ~5M RPS |
| Posts created per day | ~500M |
| Candidate pool per user per feed load | ~1,500 posts |
| Features computed per ranking | ~100,000 |
| Ad slots per feed scroll | 1 in every 5 posts |
| Prediction models running in parallel | 50+ |

---

## 3. Functional Requirements

- User opens Facebook → sees personalized feed of posts, stories, reels, ads
- Feed refreshes on pull-to-refresh and infinite scroll
- Posts from friends, pages, groups, and suggested content
- Multiple content types: text, photo, video, reel, link, event, marketplace listing
- Real-time signals: if your friend just commented on a post, that post gets a boost
- Ad injection: 1 ad per 5 organic posts, targeted by advertiser criteria
- Notifications for high-priority content (friend's birthday post, event reminder)

---

## 4. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| Feed load latency (P99) | < 200ms |
| Freshness | Near real-time — new high-engagement posts surface within minutes |
| Availability | 99.99% |
| Fairness | No single content type (video vs. text) monopolizes feed |
| Integrity | No misinformation, spam, or policy violations in top content |
| Personalization coverage | 100% of users, including new accounts |

---

## 5. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        FACEBOOK CLIENT                               │
│                (iOS / Android / Web)                                 │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      API GATEWAY                                     │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    FEED ORCHESTRATION SERVICE                        │
│     (Manages the full pipeline: retrieve → score → assemble)        │
└──────┬────────────────────────────────────────────────┬────────────┘
       │                                                │
       ▼                                                ▼
┌─────────────────────────┐              ┌─────────────────────────────┐
│  CANDIDATE RETRIEVAL    │              │    AD RETRIEVAL              │
│  (Social Graph Lookup)  │              │    (Ad Auction Service)      │
└─────────────────────────┘              └─────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    MULTI-STAGE RANKING PIPELINE                      │
│                                                                       │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────┐ │
│  │  Stage 1    │  │   Stage 2    │  │   Stage 3    │  │ Stage 4  │ │
│  │  Light      │  │   Heavy      │  │   Re-Ranking │  │ Integrity│ │
│  │  Ranking    │  │   Ranking    │  │   (Diversity)│  │  Filter  │ │
│  │  (1,500→500)│  │  (500→100)   │  │  (100→25)    │  │ (25→25)  │ │
│  └─────────────┘  └──────────────┘  └──────────────┘  └──────────┘ │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│              FEATURE STORE (TAO + Manifold + FBLEARNER)              │
│  User features | Edge features | Post features | Context features    │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 6. Component Breakdown

### Social Graph Service (TAO)
Meta's **TAO (The Associations and Objects)** is a distributed graph database that stores the social graph. TAO serves the "who are this user's friends and what did they post recently?" query. TAO is optimized for:
- Single-hop reads (friends of user X)
- Association queries (posts liked by user X in last 7 days)
- High fan-out (users with 5,000 friends)

### Candidate Retrieval
Given a user's social graph (friends, pages followed, groups), fetch all posts from the last 7 days. This produces ~1,500 raw candidates. For users with 5,000 friends, this is resource-intensive. The solution:
- Cache friend lists in TAO with TTL
- Precompute "active friends" (friends who posted in last 48 hours)
- Use a "social compass" index — posts are indexed by creator and TAO returns them in a single fanout

### Multi-Stage Ranking (4 Stages)
**Stage 1 — Light Ranking (1,500 → 500):**
A fast gradient-boosted model (GBM) with ~200 features. Sub-millisecond per post. Eliminates obviously irrelevant content.

**Stage 2 — Heavy Ranking (500 → 100):**
A deep neural network (Meta's DLRM variant) with 100,000 features. Predicts multiple outcomes simultaneously:
- P(like | user, post)
- P(comment | user, post)
- P(share | user, post)
- P(hide | user, post) (negative signal)
- P(report | user, post) (integrity signal)
- P(video watch time ≥ 80% | user, post)

Each prediction is multiplied by a business weight and summed: `score = w1×P(like) + w2×P(comment) + w3×P(share) - w4×P(hide)`

**Stage 3 — Re-Ranking (100 → 25):**
Applies diversity and freshness constraints:
- No more than 3 consecutive posts from the same person
- Mix of content types (video, text, photo, link)
- Inject "suggested content" from outside social graph (discovery)
- Boost posts with high recent engagement velocity

**Stage 4 — Integrity Filter:**
Policy enforcement layer. Classifiers check for:
- Misinformation (partnership with fact-checkers)
- Spam and engagement bait
- Hate speech, graphic content
- Clickbait headlines

If any classifier fires, post is demoted or removed from feed.

### Feature Store (Manifold + FBLearner)
Meta's internal feature platform. Features are computed at different freshness levels:
- **Real-time** (seconds): post engagement counts, user active session context
- **Near real-time** (minutes): trending signals, viral velocity
- **Hourly**: updated user interest embeddings
- **Daily**: long-term user preferences, demographic features

---

## 7. Data Flow

### Feed Load Request
```
1. User opens Facebook → GET /feed request → API Gateway

2. Feed Orchestration Service:
   a. Async: Query TAO for user's social graph (friends, pages, groups)
   b. Async: Fetch user features from Manifold feature store
   c. Async: Query Ad Auction service for ad slots

3. Candidate Retrieval:
   a. Fan out to all friend/page/group edges in TAO
   b. Collect posts from last 7 days
   c. Return ~1,500 post IDs + basic metadata

4. Feature Assembly:
   a. For each of 1,500 posts: fetch post features (engagement counts, author features)
   b. For each user-post pair: compute interaction features (did user engage with author before?)
   c. Assemble 100K-dimensional feature vector per post

5. Stage 1 Ranking: GBM scores all 1,500 → return top 500

6. Stage 2 Ranking: DLRM scores 500 → return top 100 with multi-label scores

7. Stage 3 Re-ranking: Diversity + freshness constraints → top 25 organic posts

8. Ad Injection: Insert 5 ads (1 per 5 organic posts) → 30 total items

9. Stage 4 Integrity: Remove any policy violations → final feed

10. Return JSON feed payload to client
```

### Real-time Signal Update (Post Going Viral)
```
1. A post starts getting 1,000 likes/minute
2. Kafka event stream captures engagement events
3. Real-time aggregation service (Flink) updates post engagement counter
4. High-velocity signal written to Redis with TTL 1 hour
5. Next feed load for users connected to this post → elevated score
```

---

## 8. Tradeoffs

### Chronological vs. Ranked Feed
**Decision:** Ranked feed.

Meta switched from chronological in 2009. With 338 friends and 150 pages, a chronological feed means a prolific friend dominates and quiet friends disappear. Ranked feeds ensure diverse signal. Meta gives users a "Most Recent" toggle but defaults to ranked.

### Single Model vs. Multi-stage Pipeline
**Decision:** Multi-stage pipeline.

A single model scoring all 1,500 candidates at DLRM depth would take ~2 seconds per user. The staged approach achieves the same final quality in <100ms by using cheap models to prune the candidate set.

### Optimizing for Engagement vs. Well-being
**Decision:** Ongoing controversy.

Maximizing pure engagement (time spent, reactions) tends to amplify emotionally charged content. Meta's 2021 algorithm update added a "meaningful interactions" signal — comment threads and shares are weighted higher than passive likes. They also demote "engagement bait" (posts that explicitly ask for likes/shares).

---

## 9. Bottlenecks and Failure Modes

### Bottleneck 1: TAO Read Hotspots
Celebrity pages (100M followers) generate massive read fanout. When a celebrity posts, 100M users' feed requests all touch the same TAO objects.
- **Mitigation:** Multi-tier caching. Celebrity posts are cached at every layer. TAO has a follower-optimized read path for "power pages."

### Bottleneck 2: Feature Store Freshness vs. Latency
Real-time features improve ranking quality but add latency. A post that just went viral needs its engagement count updated within 30 seconds to appear in feeds.
- **Mitigation:** Tiered feature freshness. Low-stakes features (user demographics) are stale-cache-ok. High-velocity features (post engagement count) are served from Redis with 30s TTL.

### Failure Mode: Model Training-Serving Skew
The ranking model trains on logged features, but serving reads features from a different path. If the feature pipelines diverge, model quality degrades silently.
- **Mitigation:** FBLearner enforces that training features and serving features use the same transformation code. Shadow mode: log both training-path features and serving-path features and compare distributions daily.

---

## 10. Scaling Strategy

### Current Scale (2.1B DAU)
- TAO: 300M+ queries/second across 50+ data centers
- DLRM: Embedding tables with 10B+ parameters, sharded across thousands of GPUs
- Kafka: Petabytes/day of engagement events
- Manifold: Trillion+ feature values served daily

### Handling 5x Growth
1. **Regional feed shards** — US, EMEA, APAC get separate ranking clusters. Reduces cross-region latency.
2. **Learned candidate retrieval** — Replace graph fanout with a two-tower retrieval model that retrieves relevant posts without querying every edge in the graph.
3. **Embedding compression** — Reduce DLRM embedding dimensions via distillation. Smaller model = fewer GPUs = lower cost.
4. **Hierarchical caching** — Precompute feed for users predicted to open app in next 10 minutes. Store in CDN edge cache. Serve precomputed feed on app open, refresh in background.
