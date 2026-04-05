# ML System Design: Ad Ranking (Ad CTR Prediction)

## Problem Framing

**Business objective:** Maximize revenue from ads while maintaining user experience.

**The economic model:** Most ad systems use a **second-price auction** (Vickrey auction):
- Advertisers bid a maximum CPM (cost per thousand impressions) or CPC (cost per click)
- Ads are ranked by: `expected_value = predicted_CTR × bid`
- Highest expected_value wins the slot
- Winner pays the second-highest bid + $0.01

**Why predicted CTR matters:** An advertiser bidding $10 with 1% CTR has expected value $0.10. An advertiser bidding $1 with 20% CTR has expected value $0.20. The lower bid wins because it's more likely to generate a click (and revenue for the platform).

**ML objective:** Accurately predict P(click | user, ad, context) so the auction ranks ads by true economic value.

**Secondary objectives:**
- P(conversion | click, user, ad) — predict post-click conversion for value-based bidding
- P(engagement | user, ad) — for social ads, measure likes/shares/comments

**Key constraint:** The system must score 1,000–10,000 candidate ads per auction in < 10ms. Every millisecond of latency costs revenue.

---

## Data Pipeline

### Training Data
| Source | Volume | Signal |
|--------|--------|--------|
| Ad impressions | Billions/day | Exposure record |
| Click events | Millions/day | Positive label |
| Conversion events | Hundreds of thousands/day | Strong positive |
| Scroll-past events | Billions/day | Implicit negative |
| Hide-ad events | Millions/day | Strong negative |
| Advertiser feedback | Weekly | Quality signal |

### Click Attribution
Not every "conversion" is caused by the ad. Attribution models determine credit:
- **Last-click attribution:** Simplest — 100% credit to last clicked ad
- **Multi-touch attribution:** Split credit across all ad touchpoints
- **Data-driven attribution (DDA):** ML model estimates counterfactual contribution of each touch

For training, use a 7-day conversion window: if user converts within 7 days of clicking, label that impression as a positive conversion.

### Delayed Feedback Problem
- A user clicks an ad on day 1
- Conversion happens on day 5
- The click event is labeled as "no conversion" until day 5
- **Problem:** Training on partial data before conversion window closes introduces label noise

**Solution:** Importance-weighted training on "aged" data (only use impressions from > 7 days ago with complete labels). For real-time learning, use the click as a proxy label and correct with a conversion uplift model.

---

## Feature Engineering

### User Features
| Feature | Description | Freshness |
|---------|-------------|-----------|
| User demographics | Age, gender, location | Static |
| Interest segments | Inferred interest categories (IAB taxonomy) | Daily |
| Purchase intent signals | Recent search/browse in product category | Hourly |
| Ad engagement history | CTR on previous ads by category | Daily |
| Device type | Mobile, desktop, tablet | Session |
| Platform engagement | DAU, session length, content preferences | Daily |

### Ad Features
| Feature | Description | Freshness |
|---------|-------------|-----------|
| Ad creative embedding | Visual/text embedding of ad creative | On upload |
| Advertiser ID embedding | Learned from historical performance | Daily |
| Landing page quality score | Relevance, load speed, bounce rate | Weekly |
| Historical CTR (by segment) | Past CTR segmented by user demographics | Hourly |
| Ad relevance score | Semantic match to user interests | Daily |
| Ad age | Time since ad was created | Real-time |
| Ad fatigue indicator | How many times has this user seen this ad? | Real-time |

### Context Features
| Feature | Description |
|---------|-------------|
| Ad position | Position 1 has 2–5x CTR vs. position 5 |
| Page context | Content of the page where ad is shown |
| Time of day | Peak engagement hours differ by category |
| Session context | What is the user doing right now? |
| Competing ads in session | What other ads has this user seen today? |

### Feature Interaction (Critical)
Ad ranking models depend heavily on **interaction features**:
- User-ad category match: User browses travel + ad is for hotels → high CTR
- Recency × intent: User searched for "running shoes" 10 minutes ago + shoe ad → very high CTR
- Device × ad format: Video ads perform differently on mobile vs. desktop

---

## Model Training

### Model Architecture: Wide & Deep

```
Wide Component (Memorization):
  - Cross-product features: user_segment × ad_category
  - Direct lookup for known (user, ad) combos
  - Linear model with L1 regularization

Deep Component (Generalization):
  - Input: user embeddings + ad embeddings + context embeddings
  - MLP: 1024 → 512 → 256 → 128 → output
  - Handles unseen (user, ad) combinations

Combined output:
  P(click) = sigmoid(w_wide × x_wide + w_deep × x_deep + b)
```

**Why Wide & Deep:**
- Wide component memorizes "user type X always clicks category Y ad" — no generalization needed for known patterns
- Deep component handles new users, new ads, novel combinations

### Alternative: DCN (Deep & Cross Network)
```
Input features (concatenated)
         │
         ├──▶ Cross Network: explicit feature interactions
         │    x1 = x0 × x0^T × w + x0 (cross layer 1)
         │    Captures: price × category, time × device, etc.
         │
         └──▶ Deep Network: implicit high-order interactions
              MLP layers
              
Outputs concatenated → final sigmoid → CTR prediction
```

### Training Scale
- Training examples: 1T+ impressions per year at large platforms
- Model parameters: 10B–1T (large ad models have massive embedding tables)
- Distributed training: Parameter server architecture (embedding tables on CPU servers, dense layers on GPU)
- Training frequency: Full retrain weekly + daily incremental fine-tuning

---

## Model Evaluation

### Offline Metrics
| Metric | Description | Why It Matters |
|--------|-------------|----------------|
| AUC-ROC | Ranking ability | Standard calibration |
| Log Loss (cross-entropy) | Calibration quality | Critical — directly impacts auction revenue |
| Normalized Entropy (NE) | Log loss / entropy of average CTR | Relative to baseline |
| Calibration curve | Predicted vs. actual CTR by decile | Miscalibrated = wrong bids win |

**Calibration is critical.** If the model predicts CTR = 0.10 but actual CTR = 0.05, high-bidding advertisers overpay and the auction is unfair. Well-calibrated models: predicted CTR ≈ actual CTR at every decile.

### Online Evaluation
- **A/B test:** New model vs. production model
- **Primary metrics:** Revenue per 1,000 impressions (RPM), CTR, conversion rate
- **Guardrail metrics:** User ad fatigue score, hide-ad rate, session quality

---

## Model Deployment

### Multi-Stage Ad Serving Pipeline

```
Ad Request (user, context, N ad slots available)
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 1: TARGETING (< 2ms)                                         │
│  - Query targeting database: which ads are eligible for this user?  │
│  - Filters: geography, age, device, audience segments               │
│  - Returns: 10,000 eligible ad candidates                           │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 2: LIGHT RANKING (< 3ms)                                     │
│  - Simple model (logistic regression or shallow GBM)                │
│  - Filters 10,000 → 500 candidates                                  │
│  - Features: only pre-computed, no real-time lookup                 │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 3: HEAVY RANKING (< 8ms)                                     │
│  - Full Wide & Deep model with all features                         │
│  - Fetches real-time features (ad fatigue, session context)         │
│  - Scores 500 candidates                                            │
│  - Returns top 20 with CTR predictions                              │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 4: AUCTION (< 1ms)                                           │
│  - expected_value[i] = predicted_CTR[i] × bid[i]                   │
│  - Sort by expected_value → assign to slots                         │
│  - Calculate clearing price (second-price rule)                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Budget Pacing
An advertiser with a $10,000/day budget can't spend it all in the first hour (when traffic is high). Budget pacing distributes spend evenly across the day.

**Implementation:** Each advertiser has a pacing multiplier that modulates their effective bid:
```
pacing_multiplier = 1.0 if on pace
pacing_multiplier → 0.0 as budget exhausts ahead of schedule
effective_bid = base_bid × pacing_multiplier
```

---

## Online Inference

### Ad Fatigue Feature (Real-Time)
"How many times has this user seen this specific ad in the last 24 hours?"

**Implementation:**
```
On each impression:
  Redis INCR ad_impression:{user_id}:{ad_id} 
  Redis EXPIRE ad_impression:{user_id}:{ad_id} 86400 (24h TTL)

At scoring time:
  Redis GET ad_impression:{user_id}:{ad_id} → fatigue count
  Lookup < 1ms
```

### Embedding Serving
Ad and user embeddings are large (10B+ parameters for large platforms). They can't fit on a single machine.

**Solution:** Parameter server architecture
- Embedding tables (categorical features → dense vectors) sharded across CPU servers
- Dense model layers on GPU
- At serving time: fetch embeddings from parameter servers → GPU for dense computation

---

## Monitoring

### Critical Production Metrics

| Metric | Alert Condition |
|--------|----------------|
| Revenue per mille (RPM) | Drop > 2% vs. 7d average |
| CTR | Drop > 5% vs. 7d average |
| Model prediction distribution | PSI > 0.1 |
| Auction clearing price | Abnormal spike/drop |
| Budget utilization rate | < 80% (advertisers not spending) |
| Ad serving latency P99 | > 15ms |
| Invalid traffic rate | > 0.5% (click fraud) |

### Click Fraud Detection
Competitors, publishers, and bots generate fake clicks to drain competitor budgets or earn publisher revenue.

**Detection:**
- Velocity: > 10 clicks in 1 minute from same IP/device
- Behavioral: Same user clicking same ad repeatedly
- Traffic patterns: Click rates from specific publishers significantly above average

**Response:** Invalid clicks filtered before billing. Suspicious traffic sources blacklisted.

---

## Retraining Strategy

Ad models degrade fastest of any ML system because:
- User interest changes hourly (a user who just searched for flights should see flight ads NOW)
- New advertiser campaigns launch daily
- News events shift user attention unpredictably

### Continuous Training (Online Learning)
For real-time CTR adaptation:
```
Impression event → Kafka → Online learning service
  - Mini-batch gradient descent on last 10,000 impressions
  - Update model parameters every 5 minutes
  - Only update top layers (embedding tables too large for online updates)
  - Full retrain weekly (ensures stability, prevents catastrophic forgetting)
```

### Cold Start for New Ads
A new ad has zero impression history → no historical CTR.

**Solutions:**
1. **Content-based initialization:** Use ad creative embedding similarity to find similar historical ads. Initialize CTR prediction from similar ads' performance.
2. **Exploration:** Show new ads to 1% of traffic at full priority. Collect real CTR data. Converge to personalized prediction within 1,000 impressions.
3. **Advertiser history:** Ads from high-performing advertisers get a warm start from advertiser-level historical CTR.
