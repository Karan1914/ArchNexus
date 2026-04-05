# Case Study: YouTube Video Recommendation System

## 1. Business Problem

YouTube has 2.7B logged-in users and 500 hours of video uploaded every minute. The recommendation system determines which of 800M+ videos each user sees on their homepage and in the "Up Next" sidebar. YouTube's mission is to surface the right video, to the right user, at the right moment.

The recommendation system drives **70% of what people watch on YouTube**. Every percentage point of improvement in recommendation quality translates to billions of additional watch-hours per year and hundreds of millions in ad revenue.

The challenge is simultaneously:
- Serving fresh, relevant content from 800M+ videos at <200ms
- Optimizing for long-term user satisfaction (not just immediate clicks)
- Respecting creator diversity (not starving the long tail)
- Maintaining platform integrity (no misinformation, extremism, or policy violations surfacing in recommendations)

**Business metrics:**
- Watch time per session
- Return visit rate
- Session length
- User satisfaction (surveyed)
- Borderline content rate (integrity metric)

---

## 2. Scale Assumptions

| Metric | Value |
|--------|-------|
| Monthly Active Users (logged in) | 2.7B |
| Daily Active Users | ~120M |
| Videos in catalog | 800M+ |
| Hours of video uploaded/minute | 500 hours |
| Homepage recommendation requests/day | ~5B |
| "Up Next" recommendation requests/day | ~20B |
| Concurrent viewers (peak) | ~80M |
| Predictions per recommendation request | 100,000+ scored videos (in 2 stages) |

---

## 3. Functional Requirements

- Homepage: 20–30 recommended videos per user per visit
- "Up Next" sidebar: 10–20 recommended videos after each video watch
- Search results: Ranking of search results by relevance + personalization
- Notifications: Push recommended video via notification
- New user cold start: Sensible recommendations from day 1
- Multi-device: Recommendations sync across mobile, desktop, TV
- Content freshness: New uploads discoverable within hours of upload

---

## 4. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| Homepage load latency (P99) | < 200ms |
| "Up Next" latency (P99) | < 100ms (shown before current video ends) |
| Freshness | New viral videos surface within 2–4 hours |
| Availability | 99.99% |
| Integrity | <0.5% borderline content in recommendations |
| Coverage | All 800M videos eligible for recommendation (no artificial suppression of long-tail) |

---

## 5. High-Level Architecture

YouTube's recommendation system is described in their landmark 2016 paper: "Deep Neural Networks for YouTube Recommendations" and updated subsequently.

```
┌─────────────────────────────────────────────────────────────────────┐
│                        YOUTUBE CLIENT                                │
│            (Web, iOS, Android, Smart TV, Embedded)                  │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   API GATEWAY / LOAD BALANCER                        │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│               RECOMMENDATION ORCHESTRATION SERVICE                   │
└──────────────┬────────────────────────────────────────┬─────────────┘
               │                                        │
               ▼                                        ▼
┌──────────────────────────────┐        ┌──────────────────────────────┐
│    CANDIDATE GENERATION       │        │    RANKING SERVICE            │
│                               │        │                               │
│  Two-Tower Neural Network     │        │  Deep Ranking Model (DNN)     │
│  - User Tower (embeddings)    │──────▶ │  - 100,000 features           │
│  - Item Tower (embeddings)    │        │  - Multi-task (CTR, watch     │
│  - ANN Search (ScaNN)         │        │    time, likes, satisfaction) │
│  - Returns top 500 candidates │        │  - Returns top 50 videos      │
└──────────────────────────────┘        └──────────────────────────────┘
               │                                        │
               ▼                                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  POST-RANKING & POLICY LAYER                         │
│                                                                      │
│  - Diversity enforcement (no 5 videos from same channel in top 10)  │
│  - Freshness boost (new uploads get exploration window)              │
│  - Integrity filter (classifiers for borderline content)             │
│  - "Don't repeat" filter (remove watched videos)                     │
└─────────────────────────────────────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA INFRASTRUCTURE                           │
│                                                                      │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────────────┐   │
│  │  BigTable   │  │  BigQuery    │  │   Pub/Sub + Dataflow       │   │
│  │  (User      │  │  (Training   │  │   (Real-time event stream) │   │
│  │   activity) │  │   data lake) │  │                            │   │
│  └─────────────┘  └──────────────┘  └───────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 6. Component Breakdown

### Stage 1: Candidate Generation (Two-Tower Network)
The most computationally challenging problem: pick 500 relevant videos from 800M. YouTube uses a two-tower deep neural network:

**User Tower inputs:**
- Watch history (last 50 videos, encoded as average embeddings)
- Search query history (last 10 queries)
- Demographics (age, gender, country)
- Context (time of day, device type)
- Engagement history (likes, dislikes, comments)

**Item Tower inputs:**
- Video ID embedding
- Channel embedding
- Topic/category embeddings
- Title and description embeddings (BERT-based text encoder)
- Upload freshness (hours since upload)
- Engagement statistics (views, like ratio, watch-through rate)

**Both towers produce a 64-dimensional embedding.** Similarity = dot product. At serve time, user embedding is computed and then ANN search (using Google's ScaNN) finds the 500 most similar videos from the pre-indexed item embedding space.

### Stage 2: Deep Ranking Network
A deep neural network with ~100K features that ranks 500 → 50. Key features:
- All features from candidate generation PLUS
- Expected watch time (regression target, not classification)
- Historical engagement between this user and this channel
- Video recency and trending velocity
- User's stated satisfaction rating on similar content
- Diversity from already-shown items in this session

Multi-task learning: The model simultaneously predicts:
1. CTR (will user click?)
2. Watch time if clicked (how long will they watch?)
3. Post-watch satisfaction (will they rate it positively?)
4. Long-term satisfaction (will this contribute to user retention?)

Each task has a weight. YouTube's insight: **optimizing for CTR alone creates clickbait**. Weighting watch time + satisfaction produces better long-term engagement.

### Exploration vs. Exploitation
YouTube uses an "exploration budget": 10–15% of homepage slots are allocated to exploration — videos the user hasn't seen, from channels they don't follow, testing whether the user might enjoy new content types. This prevents the filter bubble and surfaces new creator content.

### Video Freshness Boost
New videos get an exploration window: for the first 24 hours after upload, a video gets a temporary score boost to surface it to a small fraction of potentially interested users. If early engagement metrics are positive (high CTR, high watch-through), the boost continues. If not, the video settles into organic score. This is how new creators get initial distribution.

---

## 7. Data Flow

### Training Data Pipeline
```
1. User interactions logged:
   - video_id, user_id, watch_time, like/dislike, skip, full_watch
   - Published to Pub/Sub → Dataflow pipeline → BigQuery

2. Daily training job (TensorFlow on TPU pods):
   a. Sample training examples from BigQuery
      - Positive: watched ≥ 50% of video
      - Negative: shown but not clicked (implicit negative)
   b. Train two-tower model (candidate generation)
   c. Train ranking DNN
   d. Export model checkpoints

3. Item embeddings computed for all 800M videos
   ANN index built (ScaNN) → deployed to candidate generation fleet

4. User embeddings: NOT precomputed for all 2.7B users
   (Too expensive) → computed on-demand at serve time using recent history
```

### Online Serving (Homepage Load)
```
1. User opens YouTube → API Gateway → Recommendation Service

2. User Tower: compute user embedding from:
   - Bigtable: last 50 watched video IDs
   - Bigtable: last 10 search queries
   - Session context: device, time, location

3. ScaNN ANN search: user embedding → top 500 candidate video IDs
   Latency budget: <20ms

4. Feature assembly for 500 candidates:
   - Video metadata from Bigtable (title, channel, category, stats)
   - User-video interaction features
   - Assemble 100K feature vector per video

5. Ranking DNN: score all 500 → top 50 videos
   Latency budget: <50ms

6. Post-ranking:
   - Remove already-watched videos
   - Enforce diversity (channel/topic variety)
   - Apply integrity filters
   - Insert exploration videos (10% of slots)
   - Inject promotional slots (YouTube Premium, YouTube Originals)

7. Return 20 videos to client
   Total pipeline: <150ms
```

---

## 8. Tradeoffs

### Watch Time vs. Click-Through Rate
**Decision:** Watch time weighted 5–10x higher than CTR.

In the early YouTube (pre-2012), the recommendation algorithm optimized for clicks. This created a massive clickbait ecosystem — thumbnails designed to trick clicks, regardless of quality. In 2012, YouTube switched to watch time as the primary signal. Quality improved dramatically but clickbait thumbnails still persist (they still boost CTR).

### User Tower: Precomputed vs. Real-time
**Decision:** Real-time computation at serve time.

With 2.7B users, precomputing user embeddings for all users and keeping them fresh is prohibitively expensive. YouTube computes the user embedding at serve time using the last 50 watched videos (already cached in Bigtable). This adds ~10ms to latency but ensures recommendations reflect the user's current watch session.

### Long-Context History vs. Recent Signals
**Decision:** Weighted blend.

A user who spent 2 years watching cooking videos but just watched 5 gaming videos in the last week → should get more gaming content. YouTube uses an attention mechanism that weights recent actions higher but retains long-term interest signals. The "context window" for recommendations is approximately 50 recent videos.

---

## 9. Bottlenecks and Failure Modes

### Bottleneck 1: ScaNN Index Rebuild
When 500 hours of video are uploaded every minute, the item embedding index must be rebuilt continuously. The full 800M video index takes 4+ hours to rebuild.
- **Mitigation:** Incremental index updates — new videos are indexed into a separate "new content" index that gets merged periodically. New uploads are served from the fresh index within 2 hours.

### Bottleneck 2: Popular Channel Starvation
If the ranking model consistently recommends MrBeast videos to every user, smaller creators get zero distribution → they leave → content diversity drops → platform loses.
- **Mitigation:** Creator fairness constraints: no single channel can represent more than 5% of total recommendation impressions across all users. Exploration budget ensures long-tail creators get exposure.

### Failure Mode: Recommendation Rabbit Holes
User watches one conspiracy theory video → algorithm recommends more extreme content → user radicalizes. This is well-documented and was a major policy issue for YouTube.
- **Mitigation:** Classifiers for "borderline content" (not violating policy but near the edge). Borderline content gets a recommendation demotion multiplier — it can still be found via search but not actively recommended. Verified authoritative sources get a boost on news/health topics.

---

## 10. Scaling Strategy

### Current Infrastructure
- ScaNN: Google's custom ANN library, deployed on Google's internal infrastructure
- TPU pods: Training on Google's TPUs (4th-gen, 10x faster than A100 for TF workloads)
- Bigtable: Stores user watch history, video metadata — petabyte scale
- Spanner: Used for some consistency-critical metadata

### Path to 10x Scale
1. **Hierarchical candidate generation** — Add an intermediate "topic retrieval" step before video retrieval. User → top 10 relevant topics → top 50 videos per topic. Reduces ANN search space by 100x.
2. **Device-specific models** — Mobile users have different content preferences than TV viewers. Separate ranking models per device type.
3. **Federated learning** — Train candidate generation models partially on-device to improve personalization without sending raw watch history to servers.
4. **Multimodal embeddings** — Use video frames + audio + transcript to build richer item embeddings. Better cold-start for new videos with zero engagement history.
