# Case Study: Uber Ride Matching System

## 1. Business Problem

Uber operates a real-time two-sided marketplace: riders need a car within minutes, and drivers need a fare that makes driving economically viable. The matching system is the engine of this marketplace. A bad match means:
- Rider waits too long → cancels → churn
- Driver accepts a trip that takes 20 minutes to reach the rider → economics break down
- Supply and demand become imbalanced → surge pricing spikes → more churn

**The core metric:** Minimize expected time-to-pickup (ETP) while maximizing driver utilization and gross bookings.

**Business metrics to optimize:**
- ETA accuracy (promised vs. actual pickup time)
- Cancellation rate (rider and driver)
- Driver utilization rate (% of time driving with a passenger vs. idle)
- Marketplace efficiency (trips completed per driver-hour)

---

## 2. Scale Assumptions

| Metric | Value |
|--------|-------|
| Daily trips | ~20M globally |
| Peak concurrent ride requests | ~500K |
| Active drivers (globally, peak) | ~5M |
| Cities | 70+ countries, 10,000+ cities |
| Location pings from drivers | Every 4 seconds |
| Location updates processed/second | ~1.25M |
| Matching decisions/second (peak) | ~50K |
| ETA computation requests/second | ~500K |

---

## 3. Functional Requirements

- Rider opens app → sees driver ETAs in real time
- Rider requests ride → system matches to optimal available driver
- Driver receives trip request → accepts or declines within 15 seconds
- If declined, system re-matches to next best driver
- Driver location tracked continuously (every 4 seconds)
- ETA shown to rider throughout pickup journey
- System handles surge pricing when demand > supply
- Supports ride types: UberX, UberXL, UberBlack, UberPool

---

## 4. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| Match latency | < 500ms from request to offer sent to driver |
| Location update processing | < 1 second lag |
| ETA accuracy | ± 30 seconds for 90% of trips |
| Availability | 99.99% (a down Uber = zero revenue) |
| Geo-consistency | Driver and rider positions consistent across services |
| Scalability | Handle 10x surge (Super Bowl, New Year's Eve) |

---

## 5. High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                     RIDER APP         DRIVER APP                      │
│              (iOS/Android)          (iOS/Android)                     │
└──────────┬───────────────────────────────┬───────────────────────────┘
           │ HTTPS / WebSocket             │ HTTPS / WebSocket
           ▼                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│                    API GATEWAY (Load Balanced)                        │
│           (Auth, TLS termination, rate limiting, routing)             │
└──────────┬────────────────────┬─────────────────────────────────────┘
           │                    │
           ▼                    ▼
┌──────────────────┐  ┌──────────────────────────────────────────────┐
│  DEMAND SERVICE  │  │           SUPPLY SERVICE                      │
│  (Ride requests) │  │  (Driver location, availability, status)      │
└────────┬─────────┘  └───────────────┬──────────────────────────────┘
         │                            │
         └──────────────┬─────────────┘
                        ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     DISPATCH (MATCHING) SERVICE                       │
│                                                                       │
│   1. Find nearby available drivers (geo-index query)                  │
│   2. Score each driver (ETA + acceptance probability + utilization)   │
│   3. Send dispatch offer to best driver                               │
│   4. Handle accept / decline / timeout                                │
└───────────────────────┬──────────────────────────────────────────────┘
                        │
          ┌─────────────┼──────────────────┐
          ▼             ▼                  ▼
┌──────────────┐ ┌─────────────┐ ┌──────────────────────┐
│  GEO INDEX   │ │  ETA ENGINE │ │  SURGE PRICING       │
│  (Geohash /  │ │  (Routing,  │ │  (Supply/demand      │
│  H3 cells)   │ │  traffic)   │ │  ratio by cell)      │
└──────────────┘ └─────────────┘ └──────────────────────┘
          │
          ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     DATA STORES                                       │
│  ┌─────────────────┐  ┌──────────────────┐  ┌──────────────────┐    │
│  │ Redis            │  │ Cassandra        │  │ Kafka            │    │
│  │ (Driver positions│  │ (Trip history,   │  │ (Location stream,│    │
│  │  availability)   │  │  user profiles)  │  │  events)         │    │
│  └─────────────────┘  └──────────────────┘  └──────────────────┘    │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 6. Component Breakdown

### Supply Service
Ingests continuous location pings from all active driver apps (every 4 seconds). Updates driver position in Redis with a TTL of 30 seconds (if no ping received, driver goes "stale"). Maintains driver state machine: `OFFLINE → AVAILABLE → DISPATCHED → ON_TRIP → AVAILABLE`.

### Demand Service
Handles rider requests. Validates request, calculates upfront price, creates a trip object in Cassandra, and forwards to Dispatch.

### Geo-Index (H3 Hexagonal Grid)
Uber uses Uber H3 — a hexagonal hierarchical geospatial indexing system. Each city is divided into hexagonal cells at multiple resolutions:
- Resolution 8 (~460m across): Used for driver lookup
- Resolution 7 (~1.2km across): Used for surge pricing zones
- Resolution 9 (~170m): Used for precise pickup point matching

Driver positions are indexed into H3 cells in Redis. Finding nearby drivers = lookup cells within radius + scan drivers in those cells.

### Dispatch (Matching) Service
The core of the system. For each trip request:
1. Query Redis geo-index for all available drivers within 5km
2. Compute ETA from each driver to rider pickup (via ETA Engine)
3. Score each driver: `score = α × ETA + β × acceptance_rate + γ × utilization_bonus`
4. Send dispatch offer to top-scoring driver
5. Start 15-second acceptance timer
6. If declined/timeout → move to next driver
7. After 3 declines, expand search radius to 8km

### ETA Engine
Powered by a real-time routing engine (similar to OSRM or Google Maps). Inputs: driver location, rider location, current traffic data. Uses historical speed data per road segment + live traffic from GPS traces. Returns driving time + confidence interval. This is not just a shortest-path problem — it's shortest-time with stochastic traffic.

### Surge Pricing Engine
Runs continuously on a separate pipeline. For each H3 cell (resolution 7):
- Count active riders requesting in the last 5 minutes
- Count available drivers in the cell
- Compute demand/supply ratio
- Apply surge multiplier based on ratio curve
- Surge caps at 5x in most markets (local regulations)
- Surge is updated every 2 minutes

---

## 7. Data Flow

### Location Update Flow (Driver → System)
```
1. Driver app pings GPS location every 4 seconds
2. HTTPS POST to Supply Service
3. Supply Service publishes to Kafka topic: driver_location_updates
4. Location Consumer reads from Kafka, updates Redis:
   - GEOADD drivers_available <lng> <lat> <driver_id>
   - SET driver:{driver_id}:location {lat, lng, heading, speed}
   - EXPIRE driver:{driver_id}:location 30s
5. H3 cell index updated in Redis hash
```

### Ride Request Flow
```
1. Rider taps "Request Ride" → API Gateway → Demand Service
2. Demand Service:
   - Creates trip record in Cassandra (status: SEARCHING)
   - Publishes trip_request event to Kafka
3. Dispatch Service picks up event:
   a. GEORADIUS query on Redis → list of nearby driver IDs
   b. Batch ETA computation for top 20 drivers (parallel calls to ETA Engine)
   c. Score and rank drivers
   d. WebSocket push to top driver's app: "New trip offer"
4. Driver accepts within 15s:
   a. Driver status → DISPATCHED in Redis
   b. Trip status → MATCHED in Cassandra
   c. WebSocket push to rider: driver info + ETA
5. Driver arrives, starts trip:
   a. Status → ON_TRIP
   b. Continue location tracking for ETA updates to rider
6. Trip ends:
   a. Status → COMPLETED
   b. Fare calculated and charged
   c. Rating prompts pushed to both apps
```

---

## 8. Tradeoffs

### Batch Matching vs. Sequential Matching
**Decision:** Sequential offer (one driver at a time, ranked by score).

**Why not batch?** Batch matching (offer to N drivers simultaneously, first to accept wins) causes:
- Drivers race to accept "good" trips, ignore "bad" trips
- Multiple drivers route toward the same rider, then the extras are wasted
- Creates unfairness in driver economics

Sequential is slower (each offer takes up to 15 seconds) but produces fairer outcomes.

### H3 Hex Grid vs. Geohash
**Decision:** H3 hexagonal grid.

Geohash has boundary distortion — cells at the edge of a geohash tile have neighbors in disconnected tiles. H3 hexagons have equal-area cells and equidistant neighbors in all 6 directions, making radius queries more accurate.

### Redis vs. Cassandra for Driver Positions
**Decision:** Redis for real-time positions (sub-millisecond reads), Cassandra for durable trip history.

Driver positions change every 4 seconds. Cassandra writes are durable but slower. Redis with TTL is perfect for ephemeral, high-frequency updates. If Redis loses a position, the next ping (4 seconds later) restores it.

---

## 9. Bottlenecks and Failure Modes

### Bottleneck 1: New Year's Eve Surge
Demand spikes 10x simultaneously in every city. The matching service must process 500K concurrent ride requests.
- **Mitigation:** Pre-scale dispatch service instances on known surge events. Circuit breakers that shed load gracefully (show "high demand, longer wait" rather than crash).

### Bottleneck 2: GPS Spoofing / Driver Location Fraud
Drivers fake GPS location to appear near high-surge zones without being there.
- **Mitigation:** ML anomaly detection on location traces (speed impossible, teleportation patterns). Cross-reference with cell tower triangulation.

### Bottleneck 3: ETA Engine Under Load
Computing ETA for 20 driver candidates × 50K concurrent requests = 1M ETA calls/second.
- **Mitigation:** Cache frequent origin-destination ETAs (30-second TTL). Pre-compute ETAs for all drivers to all active demand cells every 30 seconds (background job).

### Failure Mode: Driver App Offline During Trip
Driver loses connectivity mid-trip.
- **Mitigation:** Last known position + dead-reckoning (speed × heading extrapolation). Rider app continues to show estimated position. ETA degrades gracefully.

---

## 10. Scaling Strategy

### Current Architecture (20M trips/day)
- Redis cluster: 100+ nodes, geo-index per city
- Kafka: 100+ brokers, location topic partitioned by driver_id
- Dispatch service: Stateless microservice, auto-scaled, 10K+ instances globally
- Cassandra: Global cluster, 3x replication, tunable consistency

### Path to 100M Trips/Day (5x growth)
1. **Shard dispatch by city** — Each major city gets its own dispatch cluster. SF matches SF riders with SF drivers; no global fanout.
2. **Tiered geo-index** — Sparse driver zones use coarser H3 cells (resolution 6). Dense urban cores use finer cells (resolution 9).
3. **Predictive pre-positioning** — ML model predicts where demand will spike in the next 15 minutes. Incentivize drivers to reposition proactively (reduces cold-start matching time).
4. **Pooling optimization** — UberPool requires multi-party matching optimization. Uses integer linear programming approximation within a 200ms time budget.
