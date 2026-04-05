# ML System Design: Fraud Detection

## Problem Framing

**Business objective:** Minimize financial losses from fraudulent transactions while minimizing false positives (blocking legitimate transactions).

**ML objective:** Binary classification — given a transaction and context, predict P(fraud | transaction, user, device, context).

**The core tension:** Fraud is a rare event (0.1–0.5% of transactions) but catastrophic when missed. False negatives (missed fraud) cost money. False positives (blocking legitimate transactions) destroy user trust and directly reduce revenue.

**Decision threshold:** Not 0.5. Tune precision/recall based on cost matrix:
- Cost of false negative (missed fraud): $100–$1,000+ per transaction
- Cost of false positive (blocked legitimate): $5–50 in lost transaction + customer support + churn risk

**Key constraints:**
- Latency: <100ms (transaction must complete in real time)
- Interpretability: Regulatory requirement to explain why a transaction was declined
- Adversarial: Fraudsters actively learn and adapt to evade detection

---

## Data Pipeline

### Training Data Sources
| Source | Description | Label |
|--------|-------------|-------|
| Transaction history | Amount, merchant, location, time | Labeled (fraud/legit) |
| Chargebacks | User disputed transaction = confirmed fraud | Strong positive |
| Rule engine decisions | Legacy rule-based blocks | Weak positive |
| Account activity | Login history, device changes, address changes | Context features |
| 3rd party data | IP reputation, BIN data, email risk scores | External signals |
| Device telemetry | Browser fingerprint, OS, typing patterns | Feature source |

### Label Acquisition Problem
- **Chargeback lag:** Fraud is often reported 30–90 days after the transaction. Training data has delayed labels.
- **Solution:** Training label = chargeback status at 90-day lookback. Use only transactions > 90 days old for training to ensure label completeness.
- **Real-time feedback:** Payment networks (Visa, MC) send real-time fraud signals within hours for card-present fraud.

### Class Imbalance
Fraud is 0.1–0.5% of transactions. Raw dataset is 200:1 imbalanced.

**Solutions:**
- **Oversampling (SMOTE):** Synthesize new fraud examples near existing fraud examples in feature space
- **Undersampling:** Randomly downsample legitimate transactions (cheaper, works at scale)
- **Class weights:** Set `class_weight = {0: 1, 1: 200}` in training objective
- **Threshold calibration:** After training, tune decision threshold on a hold-out set to achieve target precision/recall

---

## Feature Engineering

### Transaction Features
| Feature | Description | Computation |
|---------|-------------|-------------|
| `txn_amount` | Raw transaction amount | Direct |
| `txn_amount_zscore` | Z-score vs. user's historical mean | Rolling window |
| `merchant_category_code` | MCC of merchant | Direct |
| `is_international` | Transaction country ≠ user country | Derived |
| `is_card_present` | Physical card vs. online | Direct |
| `time_since_last_txn` | Seconds since previous transaction | Computed |
| `velocity_1h` | # transactions in last 1 hour | Aggregated |
| `velocity_24h` | # transactions in last 24 hours | Aggregated |
| `amount_velocity_24h` | Total spend in last 24 hours | Aggregated |

### User Behavior Features (Historical)
| Feature | Description | Window |
|---------|-------------|--------|
| `avg_txn_amount` | Average transaction amount | 90 days |
| `txn_count` | Total transaction count | 90 days |
| `unique_merchants` | Number of unique merchants | 30 days |
| `geographic_spread` | Standard deviation of transaction locations | 30 days |
| `night_txn_ratio` | % of transactions between 11pm–5am | 30 days |
| `new_merchant_ratio` | % transactions at new merchants | 7 days |

### Device & Session Features
| Feature | Description |
|---------|-------------|
| `device_fingerprint_match` | Does device match user's known devices? |
| `ip_address_risk_score` | 3rd party IP reputation (0–100) |
| `ip_country_match` | Does IP geolocation match card billing country? |
| `session_duration` | How long was the browsing session before purchase? |
| `cart_speed` | Time from add-to-cart to checkout (fast = bot) |
| `new_device` | Is this a device the user has never used before? |

### Graph Features (Advanced)
- **Shared device graph:** If device was used for known fraud accounts, flag
- **Address overlap:** If billing address links to multiple high-fraud accounts
- **Velocity across accounts:** Same card used across N accounts in 1 hour

---

## Model Training

### Model Selection

| Model | Pros | Cons | Best For |
|-------|------|------|----------|
| Gradient Boosted Trees (XGBoost/LightGBM) | Fast, interpretable, handles missing data | No temporal modeling | Primary production model |
| Neural Network (MLP) | Captures complex feature interactions | Black box, slower | Ensemble component |
| Isolation Forest | Unsupervised, no labels needed | Low precision | Cold start, new fraud patterns |
| Graph Neural Network | Captures account relationship signals | Complex, slow | Organized crime rings |

**Production stack:** XGBoost as primary model + GNN for organized fraud ring detection + rule engine as guardrails.

### Feature Importance (XGBoost typical)
1. `txn_amount_zscore` — anomaly relative to user's own history
2. `ip_country_match` — cross-border IP mismatch
3. `velocity_1h` — rapid transaction velocity
4. `new_device` — first-time device
5. `merchant_category_code` — high-risk merchant categories (crypto exchanges, gift cards)
6. `is_international` — international transactions are higher risk

### Training Infrastructure
- Daily retraining on rolling 90-day window
- Feature computation: Apache Flink for streaming aggregates (velocity features)
- Training: XGBoost on CPU cluster (parallelized over features)
- Calibration: Platt scaling to convert raw scores to calibrated probabilities

---

## Model Evaluation

### Metrics for Fraud Detection

| Metric | Formula | Target |
|--------|---------|--------|
| Precision | TP / (TP + FP) | >90% at operating threshold |
| Recall | TP / (TP + FN) | >80% |
| F1-Score | 2 × (P × R) / (P + R) | Maximize |
| AUC-PR | Area under precision-recall curve | >0.85 |
| False Positive Rate | FP / (FP + TN) | <0.5% (block rate) |
| $ Saved | Fraud prevented × avg fraud amount | Business KPI |

**Do not use accuracy** — a model that predicts "not fraud" 100% of the time achieves 99.5% accuracy.

### Evaluation Strategy
- **Temporal holdout:** Train on months 1–9, evaluate on months 10–12 (do NOT use random split — temporal ordering matters)
- **Population stability:** Compare fraud rate in training vs. evaluation period
- **Adversarial evaluation:** Manually craft fraud-like transactions and verify model catches them

---

## Model Deployment

### Decision Architecture (Layered Defense)

```
Transaction Request
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│  LAYER 1: HARD RULES (< 1ms)                                        │
│  - Blacklisted cards/IPs/devices → immediate block                  │
│  - Known fraud patterns (hardcoded) → immediate block               │
│  - Velocity rules (> 20 txns/hour) → challenge (MFA required)       │
└─────────────────────────────┬───────────────────────────────────────┘
                              │ (if not blocked)
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│  LAYER 2: ML MODEL (< 50ms)                                         │
│  - Compute features (real-time + precomputed)                        │
│  - XGBoost model inference                                           │
│  - Score → decision: approve / decline / challenge                   │
└─────────────────────────────┬───────────────────────────────────────┘
                              │ (high-risk scores only)
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│  LAYER 3: HUMAN REVIEW QUEUE (async, post-transaction)              │
│  - Transactions above "review" threshold go to analyst queue         │
│  - Analyst reviews, confirms/overrides                               │
│  - Decision fed back as training signal                              │
└─────────────────────────────────────────────────────────────────────┘
```

### Decision Thresholds
| Score Range | Decision | Action |
|-------------|----------|--------|
| 0–0.3 | Approve | Transaction proceeds |
| 0.3–0.7 | Challenge | Require 2FA / OTP |
| 0.7–0.9 | Review | Approve but flag for async review |
| 0.9–1.0 | Decline | Block transaction |

---

## Online Inference

### Real-Time Feature Computation
The hardest problem: velocity features (# transactions in last 1 hour) must be computed in real time, at <10ms, for millions of concurrent transactions.

**Solution: Streaming aggregation with Flink + Redis**
```
Transaction event → Kafka → Flink job
Flink job maintains sliding window aggregates per user_id:
  - COUNT transactions in [now-1h, now]
  - SUM amounts in [now-24h, now]
  - COUNT distinct merchants in [now-7d, now]

Results stored in Redis with TTL:
  fraud_features:{user_id}:velocity_1h = 3
  (Updated on every transaction event, evicted after 1 hour)

At scoring time:
  Feature fetch from Redis < 2ms
```

### Latency Budget
| Component | Budget |
|-----------|--------|
| API gateway | 5ms |
| Hard rules check | 1ms |
| Feature fetch (Redis) | 5ms |
| Precomputed feature fetch (DynamoDB) | 8ms |
| XGBoost inference (CPU) | 15ms |
| Decision logic | 2ms |
| Response serialization | 4ms |
| **Total** | **40ms** |

---

## Monitoring

### Production Monitoring (Critical)

| Metric | Alert |
|--------|-------|
| Model score distribution (PSI) | Alert if PSI > 0.1 (fraud patterns changed) |
| Block rate | Alert if > 1% (too many FPs) or < 0.05% (model degraded) |
| Chargeback rate | Alert if > 0.5% over rolling 7 days |
| Model latency P99 | Alert if > 80ms |
| Feature staleness | Alert if real-time features lag > 30 seconds |
| Fraud loss rate ($) | Primary business KPI |

### Adversarial Monitoring
Fraudsters adapt. Monitor for:
- Sudden drop in fraud score for historically risky merchants → evasion attempt
- New patterns in declined transactions → emerging attack vector
- Geographic clusters of fraud → organized ring activity

**Response:** ML team reviews weekly anomaly reports. New patterns → add hard rules or retrain immediately.

---

## Retraining Strategy

### Challenges Unique to Fraud
1. **Label delay:** Chargebacks arrive 30–90 days later. Can't retrain daily with complete labels.
2. **Concept drift:** Fraudsters evolve tactics. Model trained 6 months ago may be blind to new attack vectors.
3. **Survivorship bias:** Model only sees transactions it approved. Transactions it blocked never get labels (no chargeback on a blocked transaction). This creates a feedback loop that can degrade model over time.

### Solutions

**Label delay:** Train on "complete" labels (> 90 days old). Use weak labels (same-session fraud reports from payment network) for faster signal.

**Survivorship bias mitigation:** Periodically approve a random 1% of high-risk transactions (exploration budget). These transactions receive full chargeback monitoring. The resulting labels train the model to recognize patterns it was previously blocking blindly.

**Concept drift:** Weekly full retraining + continuous monitoring for score distribution drift. Emergency retrain procedure (can execute in 4 hours) for major new attack vectors.
