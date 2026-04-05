# Section 8 — Daily Interview Training System

## Design Philosophy

The daily training system is a **habit engine**, not a curriculum engine. The curriculum exists. Daily training is how users actually build the skill. The goal: 30 minutes of high-quality deliberate practice every day, automatically personalized to the user's level and gaps.

**Core principle:** "Interview readiness is a function of repetition, not content coverage."

---

## Daily Training Structure

Each day's training consists of exactly 5 items:

| # | Component | Time | Format |
|---|-----------|------|--------|
| 1 | Concept of the Day | 5 min | Lesson card (read) |
| 2 | Architecture Breakdown | 10 min | Step-by-step walkthrough |
| 3 | System Design Problem | 5 min | Prompt + timer (no answer yet) |
| 4 | ML System Problem | 5 min | Prompt + timer (no answer yet) |
| 5 | Quiz | 5 min | 5 questions |

**Total: ~30 minutes**

After completing all 5, user can view:
- Model solutions for problems 3 and 4
- Explanations for incorrect quiz answers
- "Go deeper" links for each item

---

## Content Generation Logic

### Adaptive Sequencing Algorithm

The daily content is not random. It follows a spaced repetition schedule:

```
For each user, maintain:
  - concepts_seen[]: list of concepts with last_seen_date and recall_score
  - gaps[]: concepts where quiz score < 70%
  - current_track_progress: which level and topic the user is on

Daily selection algorithm:
  1. Concept of Day:
     - 70% chance: next concept in current learning track (new content)
     - 30% chance: spaced repetition review (concept where recall_score is decaying)

  2. Architecture Breakdown:
     - Pull from current level case studies
     - If user is on System Design Intermediate: 
       serve Discord/Slack case study components
  
  3. System Design Problem:
     - Level-appropriate problem from bank
     - Avoid problems shown in last 60 days
  
  4. ML System Problem:
     - Level-appropriate from ML bank
     - Prioritize topics from user's stated track
  
  5. Quiz:
     - 2 questions from today's concept
     - 2 questions from recent weak areas (recall < 70%)
     - 1 question from a concept seen 7+ days ago (spaced review)
```

---

## Example Day: System Design Intermediate User

### Day 47 Daily Training

---

**Concept of the Day: Consistent Hashing**

> Consistent hashing solves a fundamental problem in distributed systems: when you add or remove a node from a cluster, how do you remap keys without invalidating everything?

**The Problem:**
Imagine you have 3 servers and you hash requests using `server = hash(key) % 3`. When you add a 4th server: `hash(key) % 4` maps almost every key to a different server. Your entire cache is invalidated.

**The Solution — Consistent Hashing:**
1. Imagine a hash ring: values from 0 to 2^32-1, arranged in a circle
2. Place each server at multiple positions on the ring (virtual nodes)
3. For each key: hash it → find the next server clockwise on the ring
4. Adding a server: only the keys between it and the previous server in the ring need to be remapped

**Result:** Adding/removing 1 of N servers remaps only ~1/N of keys, not all keys.

**Used by:** Amazon DynamoDB, Apache Cassandra, Redis Cluster, Akamai CDN

**Visual:**
```
                   0 (top of ring)
                    │
       Server C ────┤──── Server A
      /             │             \
  key_1 →──────────►│              │
                    │          Server B
                    │
                   max
```

**Why it matters in interviews:** Consistent hashing comes up in any question involving distributed caches, sharding, or load balancing. If you can explain it fluently with the ring metaphor, you immediately stand out.

---

**Architecture Breakdown: Discord's Cassandra Message Storage**

> Discord stores 4 billion messages a day. Why did they choose Cassandra, and how do they structure the data?

**Step 1: The read pattern**
Discord's messages are read in two ways:
- Fetch recent messages for a channel (last 50 messages, very frequent)
- Scroll up to read older history (less frequent)

Both queries are range queries: "give me messages for channel X, newest first."

**Step 2: Why Cassandra**
Cassandra uses a clustering key for efficient range queries within a partition. Discord's data model:
```
Partition key: (channel_id, message_bucket)
  (Each bucket = one week of messages)
Clustering key: message_id (ULID, time-ordered)
  
SELECT * FROM messages 
WHERE channel_id = '123' 
  AND message_bucket = '2024-W15'
ORDER BY message_id DESC 
LIMIT 50;
```

This query hits a single partition on a single Cassandra node. Sub-millisecond latency.

**Step 3: Bucket strategy**
Why bucket by week? Without bucketing, a popular Discord server with millions of messages would have one enormous partition → hot spot on one node. Weekly buckets distribute data evenly.

**Step 4: The tradeoffs**
- Writes: O(1), incredibly fast (Cassandra is write-optimized)
- Reads for recent history: O(1), single partition lookup
- Cross-time-period reads (scrolling back months): Requires querying multiple buckets — more complex
- Deletes: Cassandra uses tombstones (soft deletes) — too many deletes slow reads. Discord had to tune compaction.

**Interview takeaway:** When you see "time-series data at scale" in a system design problem, your first instinct should be: "partition by entity + time bucket." This pattern is universal.

---

**System Design Problem (20-min drill):**

> Design a distributed job scheduler. The system should execute scheduled jobs (like cron) at scale across 1,000 servers. Requirements: at-least-once execution, no more than 5-second delay from scheduled time, ability to handle 1 million jobs/day, support for one-time and recurring jobs.

**Hints if stuck (reveal after 15 min):**
- How do you prevent two servers from executing the same job simultaneously?
- How do you handle the case where the executor crashes mid-job?
- How does the scheduler know which jobs need to run in the next 10 seconds?

*Model solution unlocks after today's training is complete.*

---

**ML System Problem (15-min drill):**

> You're designing a real-time fraud detection model for a payments company. The model needs to make a decision in <50ms. List the features you would use, explain how you handle real-time feature computation, and describe how you'd handle the class imbalance (only 0.1% of transactions are fraud).

**Hints if stuck (reveal after 10 min):**
- What velocity features would you compute? How?
- How do you get historical user features in <10ms?
- What's the difference between oversampling and undersampling for class imbalance?

*Model solution unlocks after today's training is complete.*

---

**Daily Quiz (5 questions):**

**Q1.** In consistent hashing, adding a new node to a ring with N existing nodes causes approximately what fraction of keys to be remapped?
- A) All keys
- B) 1/2 of keys
- **C) 1/(N+1) of keys** ✓
- D) N/(N+1) of keys

**Q2.** Cassandra's data model uses which of the following for efficient range queries within a partition?
- A) Secondary index
- **B) Clustering key** ✓
- C) Materialized view
- D) Partition key

**Q3.** What problem does virtual nodes (vnodes) solve in consistent hashing?
- A) Network partitions
- B) Write latency
- **C) Load imbalance when nodes have different capacities** ✓
- D) Data replication

**Q4.** In a fraud detection model, why is AUC-PR typically more informative than AUC-ROC?
- A) AUC-PR is easier to compute
- **B) AUC-PR focuses on the minority class performance (fraud), which matters most** ✓
- C) AUC-ROC requires binary labels
- D) AUC-PR doesn't require a decision threshold

**Q5.** [Spaced review — from 7 days ago: CAP Theorem]
In an AP system (Available + Partition Tolerant), what do clients get during a network partition?
- A) An error response
- **B) Potentially stale data** ✓
- C) No response until partition heals
- D) Strongly consistent data

---

## Quiz Bank Structure

The quiz bank contains 3,000+ questions across:

| Track | Level | Questions |
|-------|-------|-----------|
| System Design | Beginner | 300 |
| System Design | Intermediate | 400 |
| System Design | Advanced | 350 |
| System Design | Expert | 250 |
| ML System Design | Beginner | 250 |
| ML System Design | Intermediate | 350 |
| ML System Design | Advanced | 300 |
| ML System Design | Expert | 200 |
| GenAI System Design | Beginner | 200 |
| GenAI System Design | Intermediate | 250 |
| GenAI System Design | Advanced | 200 |
| GenAI System Design | Expert | 150 |

### Question Types

**1. Architecture Identification**
*"Which component in this diagram is the single point of failure?"*
[Architecture diagram shown]

**2. Tradeoff Analysis**
*"You need to choose between PostgreSQL and DynamoDB for storing user sessions. The system will have 10M users and needs sub-10ms reads. Which do you choose and why?"*

**3. Scaling Problems**
*"Your system currently handles 10K requests/second. After a viral launch, you need to handle 1M requests/second by next week. Which of the following is your FIRST action?"*
- A) Add more application servers
- B) Add a CDN
- C) Add a caching layer
- D) Shard the database

**4. Failure Mode Analysis**
*"Your recommendation model's CTR has dropped 30% over the past week. Rank these potential causes in order of likelihood:"*

**5. Component Selection**
*"For real-time messaging in a chat application, which is the BETTER technology choice for maintaining 100,000 concurrent connections?"*

**6. System Design Calculation**
*"If each message is 200 bytes and you need to store 1 year of messages for 10M users who send 50 messages/day, how much storage do you need? Show your calculation."*

---

## Performance Tracking Dashboard

### User-Visible Stats
- **Streak:** Current days, personal best
- **XP this week:** Progress bar to next level
- **Weak areas:** Top 3 topics where quiz score < 70%
- **Strong areas:** Top 3 topics where quiz score > 90%
- **Completed items:** Total lessons, exercises, problems, quizzes

### Interview Readiness Score
A single composite score (0–100) that estimates interview readiness:

```
Readiness Score = 
  0.25 × (avg quiz score across all topics) +
  0.25 × (% of exercises completed for current level) +
  0.20 × (# of system design problems attempted) +
  0.15 × (consistency score: lessons completed / days enrolled) +
  0.15 × (case study completion %)

Display:
  0–40: "Early stage — focus on fundamentals"
  41–60: "Developing — building pattern recognition"
  61–80: "Strong — ready for screening interviews"
  81–90: "Advanced — ready for most system design rounds"
  91–100: "Expert — Staff/Principal level readiness"
```

---

## Content Generation (AI-Powered)

For users who exhaust the static content bank, the AI tutor generates fresh problems:

### Problem Generation Template
```
Generate a [LEVEL] system design problem that:
- Tests [CONCEPT] (e.g., consistent hashing, message queues)
- Is modeled after [COMPANY] style (e.g., Google, Netflix)
- Has these specific requirements: [REQUIREMENTS]
- Includes 3 hint levels
- Includes a model solution with tradeoff analysis
- Is solvable in [TIME] minutes

Format: [STRUCTURED JSON PROBLEM FORMAT]
```

This allows infinite content generation for power users — the top 5% who have completed all static content.
