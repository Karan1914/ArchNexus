# ML System Design: Recommendation Systems

## Problem Framing

**Business objective:** Surface content or products that increase user engagement, purchase conversion, or time spent — depending on the platform.

**ML objective translation:**
- E-commerce: maximize P(purchase | user, item, context)
- Streaming: maximize expected watch time
- Social media: maximize P(engagement: like/comment/share | user, post)
- News: maximize P(article read > 70% | user, article)

**Type of problem:** Multi-stage retrieval + ranking (not a single model problem)

**Constraints to capture in framing:**
- Freshness: How quickly must recommendations update after user action?
- Latency: P99 budget for recommendation response (50ms, 100ms, 200ms?)
- Coverage: What % of items must be recommendable?
- Business rules: Which items are excluded? (Out of stock, age-gated, regional restrictions)

---

## Data Pipeline

### Data Sources
| Source | Signal | Update Frequency |
|--------|--------|-----------------|
| Clickstream | Implicit positive (click = interest) | Real-time |
| Purchase/completion | Strong positive signal | Real-time |
| Dwell time | Implicit engagement | Real-time |
| Explicit ratings | Strong but sparse | Asynchronous |
| Searches | Intent signal | Real-time |
| Returns/unsubscribes | Negative signal | Daily batch |
| Social actions | Like, share, comment | Real-time |

### Data Pipeline Architecture
```
Raw Events
    │
    ▼
Kafka (Event Bus)
    │
    ├──▶ Flink (Real-time feature computation)
    │         │
    │         ▼
    │    Redis Feature Store (sub-second freshness)
    │
    └──▶ S3 / BigQuery (Data Lake — batch training data)
              │
              ▼
         Spark ETL (Daily batch)
              │
              ▼
         Offline Feature Store (Feast / Tecton)
```

### Training Data Construction
- **Positive examples:** User-item interactions with strong engagement (purchase, watch > 70%, 5-star rating)
- **Negative examples:** Items shown but not engaged with (impression without click)
- **Hard negatives:** Items that were clicked but immediately returned/abandoned (more informative than random negatives)
- **Label leakage prevention:** Point-in-time joins — features must be computed from data available BEFORE the interaction timestamp

---

## Feature Engineering

### User Features
| Feature | Type | Freshness |
|---------|------|-----------|
| User ID embedding | Learned (dense) | Updated daily |
| Age, gender, location | Categorical → one-hot | Static |
| Category affinity scores | Float vector (per category) | Updated hourly |
| Average price point (purchase history) | Float | Updated daily |
| Device type | Categorical | Session-level |
| Time of day, day of week | Cyclic encoding | Real-time |
| Session context (what user viewed in this session) | Sequence | Real-time |
| Last 50 interacted item IDs | Sequence → mean pooling | Near real-time |

### Item Features
| Feature | Type | Freshness |
|---------|------|-----------|
| Item ID embedding | Learned (dense) | Updated daily |
| Category, subcategory | Categorical | Static |
| Price | Float | Hourly |
| Recency (days since publish/listing) | Float | Daily |
| Popularity score (views/purchases in 7d) | Float | Hourly |
| Average rating | Float | Daily |
| Brand/creator embedding | Learned | Daily |
| Item text/image embedding | Dense (BERT/ResNet) | On item creation |

### Cross Features (User × Item)
| Feature | Description |
|---------|-------------|
| User-item category match | Has user bought from this category before? |
| User-brand affinity | Has user interacted with this brand? |
| Price-sensitivity alignment | Is item price within user's typical range? |
| Similarity to recent interactions | Cosine sim between item and user's last 10 interactions |

---

## Model Training

### Architecture: Two-Tower + Re-Ranker

#### Candidate Generation: Two-Tower Network
```
User Input Features ──▶ User Tower (Dense layers) ──▶ User Embedding (128-d)
                                                              │
                                                              │ dot product
                                                              │
Item Input Features ──▶ Item Tower (Dense layers) ──▶ Item Embedding (128-d)

Output: similarity score = dot(user_emb, item_emb)
Training: in-batch negatives + hard negatives (sampled from non-interacted items)
```

**Why two-tower:**
- Both towers are computed independently → item embeddings can be precomputed offline
- ANN search over pre-indexed item embeddings at serve time
- Scales to millions of items without scoring all at runtime

#### Ranking Model: Deep Neural Network
```
[User features] + [Item features] + [Cross features]
         │
         ▼
 Input Layer (concatenated features)
         │
         ▼
 Embedding Layer (for categorical features)
         │
         ▼
 MLP layers: 512 → 256 → 128 → 64
         │
         ▼
 Multi-head output:
   P(click)
   P(purchase)
   P(positive rating)
   P(return) [negative]
```

**Training objective:**
```
score = w1 * P(click) + w2 * P(purchase) - w3 * P(return)
```
Weights are tuned via A/B testing to optimize business KPIs.

### Training Infrastructure
- Framework: PyTorch / TensorFlow
- Compute: GPU cluster (A100s), distributed data-parallel training
- Orchestration: Airflow DAG or Metaflow pipeline
- Frequency: Candidate generation model — weekly; Ranking model — daily
- Hyperparameter tuning: Bayesian optimization (Optuna / Ray Tune)

---

## Model Evaluation

### Offline Metrics
| Metric | What It Measures |
|--------|-----------------|
| AUC-ROC | Discrimination ability (not calibrated) |
| Normalized Discounted Cumulative Gain (nDCG) | Ranking quality (are good items at the top?) |
| Mean Reciprocal Rank (MRR) | How high is the first relevant result? |
| Hit Rate @ K | Does the top-K list contain at least 1 relevant item? |
| Coverage | % of items that appear in at least one recommendation |
| Diversity | Average pairwise distance between recommended items |

### Proxy vs. Business Metrics
**Do not** optimize exclusively for CTR. CTR can be gamed with clickbait. The proxy metric chain:
```
CTR → Watch time → Session completion → Return visit rate → Subscription retention
```
Track all metrics. If CTR goes up but watch time goes down, the model learned clickbait patterns.

### A/B Testing Protocol
- **Unit of randomization:** User ID (user-level split, not request-level)
- **Traffic split:** 90% control, 5% treatment A, 5% treatment B
- **Minimum detectable effect:** 0.5% change in target metric
- **Run duration:** Minimum 2 weeks (capture weekly seasonality)
- **Guardrail metrics:** Track engagement, revenue, and churn — stop if guardrails degrade

---

## Model Deployment

### Deployment Pattern
```
1. Train new model
2. Run offline evaluation → must beat baseline by threshold
3. Deploy in shadow mode: score requests with both old and new model
   Log predictions — don't serve new model's results yet
4. Compare score distributions (check for bugs)
5. Canary deployment: 1% of traffic
6. Monitor online metrics: CTR, engagement, error rate
7. If stable for 24 hours: gradually ramp (5% → 20% → 50% → 100%)
8. Old model kept on hot standby for 48 hours after 100% rollout
```

### Model Serving Architecture
```
Client Request
    │
    ▼
Recommendation Service (Stateless, auto-scaled)
    │
    ├──▶ Candidate Generation (ANN Service)
    │        - FAISS index over item embeddings
    │        - Sharded across 50 nodes
    │        - Latency: <20ms
    │
    ├──▶ Feature Fetcher
    │        - Redis (real-time features, <2ms)
    │        - DynamoDB (offline features, <5ms)
    │
    └──▶ Ranking Model (TorchServe / TensorRT)
             - Batch scoring of candidates
             - GPU inference: <30ms for 500 candidates
```

---

## Online Inference

### Latency Budget (100ms total)
| Step | Budget |
|------|--------|
| API gateway overhead | 5ms |
| Candidate generation (ANN) | 20ms |
| Feature fetch (parallel) | 15ms |
| Ranking model (GPU batch) | 30ms |
| Post-processing (business rules) | 5ms |
| Network serialization | 10ms |
| Buffer | 15ms |
| **Total** | **100ms** |

### Caching Strategy
- **Item embeddings:** Cached in memory on ANN servers (refreshed daily)
- **User features:** Redis cache with 5-minute TTL (balance freshness vs. latency)
- **Pre-computed recommendations:** For low-activity users, precompute daily batch recommendations. Serve from cache on request.

---

## Monitoring

### Model Health Metrics
| Metric | Alert Threshold |
|--------|-----------------|
| Prediction score distribution | PSI > 0.2 (significant drift) |
| Feature value distribution | KS test p-value < 0.05 |
| CTR (online) | Drop > 5% vs. 7-day rolling average |
| Latency P99 | > 150ms |
| Error rate | > 0.1% |
| Coverage (% users getting personalized recs) | < 99% |

### Data Drift Detection
```
Daily job:
1. Compare today's feature distributions vs. last 7-day baseline
2. Compute Population Stability Index (PSI) per feature
3. PSI > 0.1: warning. PSI > 0.2: alert, trigger investigation
4. Common causes: seasonality, new product launches, data pipeline failures
```

---

## Retraining Strategy

### Triggers for Retraining
| Trigger | Condition | Action |
|---------|-----------|--------|
| Scheduled | Daily (ranking model) | Automatic retraining |
| Data drift | PSI > 0.2 on key features | Alert + manual review |
| Performance drift | CTR drops > 5% for 3 consecutive days | Emergency retrain |
| Distribution shift | Major product change / seasonality | Manual trigger |

### Incremental vs. Full Retraining
- **Full retraining:** Weekly for candidate generation model (stable preferences)
- **Incremental/online learning:** Daily fine-tuning for ranking model on last 24 hours of data
- **Warm start:** Initialize new model from previous model weights (reduces training time 60%)

### Training Data Window
- Last 90 days: Primary training window
- Last 7 days: Upsampled 3x (recency bias)
- Older than 90 days: Excluded (user preferences change)
- Exception: Long-tail items with few interactions use extended 180-day window
