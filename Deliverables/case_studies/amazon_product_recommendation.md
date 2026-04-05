# Case Study: Amazon Product Recommendation System

## 1. Business Problem

Amazon's recommendation system is one of the highest-ROI engineering investments in history. Amazon's own disclosures attribute **35% of total revenue to its recommendation engine**. The system powers:
- "Customers who bought this also bought" (item-to-item collaborative filtering)
- "Recommended for you" (personalized homepage)
- "Frequently bought together" (bundle recommendations)
- "Sponsored products" (paid placement within organic recommendations)
- "Customers who viewed this also viewed"

With 300M+ active customers and 350M+ products, the challenge is not finding good recommendations — it's finding them fast enough (under 100ms) while accounting for inventory availability, shipping eligibility, price sensitivity, and Prime membership status.

**Business metrics:**
- Incremental revenue per recommendation click
- Add-to-cart rate
- Cross-sell conversion rate
- Session depth (pages visited per session)
- Customer lifetime value influenced by recommendations

---

## 2. Scale Assumptions

| Metric | Value |
|--------|-------|
| Monthly Active Customers | 300M+ |
| Products in catalog | 350M+ |
| Product page views/day | ~3B |
| Homepage personalization requests/second | ~100K RPS |
| "Also viewed" requests/second | ~1M RPS |
| Orders/day | ~30M |
| Sellers | 2M+ third-party sellers |
| Recommendations shown per product page | 30–50 items across 5–8 rows |

---

## 3. Functional Requirements

- Every product detail page (PDP) shows "customers who bought this also bought"
- Homepage shows personalized "Recommended for you" section
- Cart page shows "Frequently bought together" for cross-sell
- Search results are re-ranked by personal relevance
- New product listings need recommendations immediately (cold start)
- Recommendations must respect: inventory availability, shipping eligibility (Prime vs. non-Prime), age restrictions, regional availability
- Sponsored products (ads) inject seamlessly into recommendation rows

---

## 4. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| PDP recommendation latency (P99) | < 100ms |
| Homepage personalization latency (P99) | < 150ms |
| Freshness | Item-to-item updated daily; homepage personalization updated hourly |
| Coverage | 100% of 350M products have at least one recommendation row |
| Inventory gate | Recommendations never surface out-of-stock items |
| Personalization | Account for purchase history, browsing history, wishlist, cart |

---

## 5. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                       AMAZON CUSTOMER                                │
│            (Web, iOS, Android, Alexa, Fire TV)                      │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    API GATEWAY / EDGE LAYER                          │
│          (CloudFront, WAF, auth, region routing)                     │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
           ┌───────────────┼───────────────────┐
           ▼               ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌────────────────────────┐
│  HOMEPAGE       │ │  PRODUCT PAGE   │ │  CART PAGE             │
│  PERSONALI-     │ │  RECOMMENDATIONS│ │  CROSS-SELL            │
│  ZATION SERVICE │ │  SERVICE        │ │  SERVICE               │
└────────┬────────┘ └────────┬────────┘ └──────────┬─────────────┘
         │                  │                      │
         └──────────────────┼──────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│               RECOMMENDATION PLATFORM (P13N)                        │
│                                                                      │
│  ┌──────────────────┐   ┌──────────────────┐   ┌────────────────┐  │
│  │  ITEM-TO-ITEM    │   │  USER-TO-ITEM    │   │  CONTEXT-AWARE │  │
│  │  (Collaborative  │   │  (Personalized   │   │  RANKING       │  │
│  │   Filtering)     │   │   Embeddings)    │   │  (Reranker)    │  │
│  └──────────────────┘   └──────────────────┘   └────────────────┘  │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
              ┌────────────────┼──────────────────┐
              ▼                ▼                  ▼
┌──────────────────┐  ┌──────────────┐  ┌────────────────────────┐
│  DYNAMO DB       │  │  S3 / EMR    │  │  INVENTORY GATE        │
│  (User profiles, │  │  (Training   │  │  (Real-time stock       │
│   precomputed    │  │   data, item │  │   availability check)  │
│   recs)          │  │   embeddings)│  │                        │
└──────────────────┘  └──────────────┘  └────────────────────────┘
```

---

## 6. Component Breakdown

### Item-to-Item Collaborative Filtering
Amazon's foundational algorithm, invented and published by Amazon in 2003. The key insight: instead of computing user-to-user similarity (which requires O(N²) user comparisons), compute item-to-item similarity offline.

**Algorithm:**
1. Build co-purchase matrix: for every pair of items (A, B), count how many customers purchased both
2. Normalize by item popularity (avoid "Harry Potter appears with everything because everyone buys Harry Potter")
3. Store top-50 similar items per product in DynamoDB
4. At serve time: look up current product → retrieve top-50 → apply personalization boost → return top-20

This scales linearly with items, not users. A 350M product catalog produces a manageable similarity index.

### User-to-Item Personalization (User Embeddings)
Beyond item-to-item, Amazon personalizes by user. A deep learning model (Transformer-based) encodes a user's:
- Purchase history (last 24 months)
- Browsing history (last 30 days)
- Search queries (last 7 days)
- Wishlist and cart contents
- Category affinities

This produces a 128-dimensional user embedding. Items also have embeddings from the same space. Personalized recommendations = ANN search over 350M item embeddings using user's position.

**Technical infrastructure:**
- User embeddings: Updated hourly via EMR batch job
- Item embeddings: Retrained weekly
- ANN index: FAISS over item embeddings, sharded across EC2 fleet
- Latency target for ANN search: <20ms

### Inventory Gate
Amazon's recommendations are worthless if they surface out-of-stock items. A real-time inventory check runs on every recommended item before it reaches the user. Out-of-stock items are either replaced with similar in-stock alternatives or dropped from the list.

**Implementation:** Items are stored in DynamoDB with an `in_stock` boolean and a `prime_eligible` flag. The inventory gate does a batch DynamoDB read for all 50 candidates before serving.

### Re-ranking Layer
After candidates are retrieved and filtered, a final re-ranker applies:
- **Price sensitivity**: If user historically buys $20–50 items, deprioritize $200 items
- **Brand affinity**: User has bought Nike 3x → boost Nike adjacent items
- **Seasonal relevance**: December → holiday gift items rise
- **Ad injection**: Sponsored products are blended using second-price auction scores
- **Business rules**: Suppress competitors' house brands, boost Amazon Basics for value-seekers

---

## 7. Data Flow

### Offline Training Pipeline (Daily/Weekly)
```
1. Clickstream + purchase events → Kafka → S3 data lake

2. EMR (Spark) jobs:
   a. Compute item co-purchase matrix (last 90 days rolling window)
   b. Compute user purchase/browse sequences
   c. Train item-to-item similarity model
   d. Train user embedding model (Transformer on action sequences)

3. Item embeddings exported → FAISS index built → deployed to recommendation fleet

4. User embeddings computed for all 300M active users → stored in DynamoDB
   (user_id → embedding vector + top_100_recommended_items)

5. Item-to-item similarities stored in DynamoDB:
   (item_id → [(similar_item_id, score), ... top 50])
```

### Online Serving Path (Product Detail Page)
```
1. Customer views ASIN B08N5WRWNW

2. Recommendation Service receives: (user_id, asin, page_context)

3. Parallel fan-out:
   a. DynamoDB lookup: item_to_item[B08N5WRWNW] → top 50 similar items
   b. DynamoDB lookup: user_recs[user_id] → top 50 personalized items
   c. DynamoDB lookup: recently_viewed[user_id] → last 10 items

4. Merge and deduplicate candidates (max 100 unique items)

5. Inventory gate: batch DynamoDB check for all 100 items → filter out-of-stock

6. Re-ranker: apply user preference model, price constraints, ad injection

7. Return top 30 items across 3 rows to frontend
   - Row 1: "Customers who bought this also bought" (item-to-item)
   - Row 2: "Recommended for you" (personalized)
   - Row 3: "Sponsored" (ads, labeled)
```

---

## 8. Tradeoffs

### Item-to-Item vs. Matrix Factorization
**Decision:** Item-to-item for PDP rows, matrix factorization/deep learning for homepage.

Item-to-item is explainable ("customers who bought this also bought X") and extremely fast at serve time (single DynamoDB lookup). Matrix factorization requires user-item scoring at runtime which is slower. Amazon uses each where it's strongest.

### Precomputed vs. Real-time Personalization
**Decision:** Hybrid. User embeddings precomputed hourly. Item-to-item static (daily). Re-ranker runs in real-time with fresh session signals.

Fully real-time personalization (computing embeddings on the fly) would add 50–100ms to every recommendation request. Precomputed embeddings with a lightweight real-time re-ranker achieves 95% of the quality at 10% of the latency.

### Implicit vs. Explicit Feedback
**Decision:** Primarily implicit (purchases, clicks, browsing time).

Amazon doesn't ask users to rate items (unlike Netflix). Instead, purchase is the gold signal, followed by cart addition, wishlist addition, and dwell time on product pages. Returns are a negative signal with high weight.

---

## 9. Bottlenecks and Failure Modes

### Bottleneck 1: Prime Day / Black Friday Spike
10x normal traffic on specific days. All services experience spike simultaneously.
- **Mitigation:** Pre-scale all recommendation services to peak capacity 6 hours before event. Pre-warm DynamoDB tables. Increase cache TTLs to 24 hours (accept stale recommendations).

### Bottleneck 2: New Seller Product Cold Start
A new seller lists 10,000 products with zero purchase history. No item-to-item data exists.
- **Mitigation:** Content-based fallback using product title, category, description (TF-IDF similarity). After first 10 purchases, collaborative filtering data is sufficient to replace content-based.

### Bottleneck 3: Inventory Data Freshness
A recommended item goes out of stock between the hourly batch update and the real-time serve.
- **Mitigation:** The inventory gate queries a real-time inventory service (not the batch-updated DynamoDB record). This adds ~5ms latency but prevents the embarrassment of clicking a recommended item and seeing "out of stock."

---

## 10. Scaling Strategy

### Current Scale
- DynamoDB: Handles millions of requests/second across recommendation tables
- EMR: Hundreds of clusters running nightly training jobs
- FAISS: ANN index sharded across 1,000+ EC2 instances
- S3 data lake: Petabytes of clickstream and purchase history

### Scaling to 1B Customers
1. **Hierarchical embeddings** — Train category-level embeddings in addition to item-level. New items inherit category embedding immediately.
2. **Graph neural networks** — Represent purchase history as a heterogeneous graph. GNN propagates signals through the graph to handle cold-start and long-tail items.
3. **Multi-objective optimization** — Jointly optimize for revenue, profit margin, seller fairness, and customer satisfaction (not just click-through).
4. **Real-time streaming features** — Integrate Flink streaming for sub-minute feature updates. User's current session context (what they're browsing right now) feeds into real-time re-ranking.
