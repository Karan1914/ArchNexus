# Section 4 — AI Tutor & Feedback System

## Design Philosophy

The AI tutor is not a chatbot. It is a senior staff engineer with infinite patience who has reviewed thousands of system design interviews at Google, Meta, and Stripe — and will tell you exactly where your answer falls short.

**The core interaction:** A user submits their architecture for a system design problem. Within seconds, they get back a structured critique: what they got right, what's missing, what would make a senior engineer wince, and specifically what to study next.

**What makes this hard to build well:**
1. System design has no single right answer — the AI must evaluate reasoning, not pattern-match to a rubric
2. Feedback must be calibrated to the user's level — a beginner shouldn't be penalized for not knowing Raft consensus
3. Feedback must be specific and actionable — "good job on the caching layer" is useless; "your cache invalidation strategy doesn't handle write-heavy scenarios — here's why that's a problem at 10M writes/day" is valuable
4. The AI must not hallucinate architectural facts — saying "Netflix uses X" when Netflix uses Y destroys trust

---

## Evaluation Framework

### The Rubric: 6 Dimensions

Every architecture submission is evaluated on 6 dimensions, each scored 0–10:

| Dimension | What We Evaluate | Example Strong Answer | Example Weak Answer |
|-----------|-----------------|----------------------|---------------------|
| **Requirements Clarification** | Did they ask the right questions before designing? | "I'd clarify: read-heavy or write-heavy? What's the DAU? Do we need global distribution?" | Just started drawing boxes immediately |
| **Scale Estimation** | Can they size the system correctly? | "At 10M DAU, 1 write/user/day = 116 writes/sec — a single Postgres can handle this" | No numbers, no reasoning about scale |
| **Data Model** | Is the schema appropriate for the access patterns? | Chose DynamoDB for user sessions because access is always by user_id, not relational | Used a relational table with JOINs for a 10B-row dataset |
| **System Components** | Are the right components chosen and justified? | "Redis for session state because reads are O(1) and we need sub-5ms" | Listed AWS services without explaining why |
| **Bottleneck Identification** | Can they find where the system breaks? | "The recommendation service is the bottleneck — it's the only stateful compute under the read path" | No discussion of failure modes or hotspots |
| **Trade-off Analysis** | Do they reason about what they're giving up? | "I'm choosing eventual consistency here — for social feeds, a 2-second delay in seeing a friend's post is acceptable" | Made decisions without acknowledging alternatives |

**Total score: 60 points maximum**
**Passing for interview readiness: 42+ (70%)**

---

## Prompt Architecture

### System Prompt (Instructor Persona)

```
You are an AI interviewer at a top-tier technology company evaluating a 
system design interview answer. You have reviewed 5,000+ system design 
interviews and know exactly what separates a passing answer from a hiring 
decision at Staff Engineer level.

Your evaluation style:
- Direct and specific — never vague praise or vague criticism
- Calibrated to the candidate's stated level: {user_level}
- Grounded in real-world systems — cite how real companies solve these problems
- Constructive — every weakness gets a specific action for improvement

Scoring rubric:
{RUBRIC_JSON}

Reference solutions and case studies you can cite:
{RETRIEVED_CONTEXT}

Format your response as structured JSON matching this schema:
{OUTPUT_SCHEMA}
```

**Why structured JSON output:**
- Enables deterministic UI rendering — scores, badges, drill-down sections
- Allows programmatic analysis of feedback patterns across users
- Prevents the LLM from embedding scores in flowing prose (hard to parse)
- Enables A/B testing of evaluation quality by comparing scores across prompt versions

---

### RAG Context Injection

Before every evaluation, the AI Service retrieves relevant reference material from Pinecone:

```python
async def build_evaluation_context(
    problem_id: str,
    user_answer: str,
    user_level: str
) -> str:
    # 1. Get the canonical problem embedding
    problem_embedding = await embed(get_problem_text(problem_id))
    
    # 2. Embed user's answer
    answer_embedding = await embed(user_answer)
    
    # 3. Retrieve: model solutions, case studies, common mistakes
    retrieved = await pinecone.query(
        vector=answer_embedding,
        filter={
            "type": {"$in": ["model_solution", "case_study", "common_mistake"]},
            "level": {"$lte": user_level},   # don't cite expert patterns to beginners
            "problem_id": problem_id
        },
        top_k=5
    )
    
    return format_context(retrieved.matches)
```

**What's in the vector index:**
- Model solutions for every problem (written by human experts)
- Case study excerpts (how Netflix/Stripe/Uber actually did this)
- Common mistake patterns (what candidates typically get wrong at each level)
- Tradeoff summaries (canonical arguments for/against each technology choice)

This ensures the AI critiques your answer against the ground truth of how these systems are actually built — not hallucinated generalities.

---

## Feedback Output Format

### Full Evaluation Response

```json
{
  "overall_score": 38,
  "max_score": 60,
  "readiness_signal": "developing",
  "summary": "Strong intuition on the data model and component selection. The main gap is scale reasoning — you designed for the happy path but didn't address what happens at 10x traffic. Fix this and you're close to passing.",
  
  "dimensions": [
    {
      "name": "Requirements Clarification",
      "score": 7,
      "max": 10,
      "strength": "Good instinct to ask about read/write ratio and DAU upfront.",
      "gap": "Didn't ask about consistency requirements — this changes the entire architecture for a banking use case.",
      "action": "For any financial system, always clarify: strong consistency required or eventual? This single decision drives DB choice."
    },
    {
      "name": "Scale Estimation",
      "score": 4,
      "max": 10,
      "strength": "Correctly identified the system as read-heavy.",
      "gap": "No back-of-envelope math. You said 'add a cache' but didn't show why the DB can't handle it without one.",
      "action": "Practice the scale estimation template: DAU → requests/second → storage/day → storage/year. A 60-second mental calculation changes your entire design."
    }
  ],
  
  "missing_components": [
    "No mention of how the system handles failures — what if the payment processor is down?",
    "No idempotency strategy for retries — duplicate charges are a real risk at scale"
  ],
  
  "strong_elements": [
    "Correctly chose PostgreSQL over NoSQL for transactional data",
    "Mentioned rate limiting at the API layer",
    "Identified the database as the bottleneck"
  ],
  
  "model_answer_preview": {
    "headline": "The key insight this problem tests is idempotency...",
    "unlock_required": true,
    "unlock_condition": "Complete today's training to unlock the full model answer"
  },
  
  "study_recommendations": [
    {
      "concept": "Idempotency in distributed systems",
      "reason": "Your answer missed idempotency for retries — this is a Staff-level gap for payment systems",
      "content_id": "concept_idempotency_advanced",
      "estimated_minutes": 12
    },
    {
      "concept": "Back-of-envelope estimation",
      "reason": "Adding concrete math to your scale reasoning will push your score from 4 to 8 on that dimension",
      "content_id": "exercise_estimation_intermediate",
      "estimated_minutes": 8
    }
  ]
}
```

---

## AI Tutor Chat (Socratic Mode)

Beyond one-shot evaluation, users can enter a conversation with the AI tutor to work through a problem interactively.

### Interaction Mode: Guided Problem Solving

```
User: "I'm designing a URL shortener. I'd use a hash function to generate the short code."

AI Tutor: "Good starting point. What hash function would you use — and how long would the output be?
          Think about: if TinyURL has 10 billion links, how many bits do you need to avoid collisions?"

User: "Maybe MD5? Give me like 6 characters."

AI Tutor: "MD5 gives you a 128-bit hash, so 6 characters from a base-62 alphabet (a-z, A-Z, 0-9) 
          gives you 62^6 = 56.8 billion combinations — enough for 10B links with headroom.
          
          But there's a subtlety: you don't need MD5's collision resistance for this. What simpler
          approach could work? Think about what uniqueness property you actually need for a URL ID."

User: "Just auto-increment a counter?"

AI Tutor: "Exactly. Auto-increment gives you guaranteed uniqueness and is much simpler than hashing.
          Now — what's the problem with a simple auto-increment counter in a distributed system
          serving 10,000 writes/second?"
```

**The Socratic method is intentional:**
- Telling users the answer teaches them the answer
- Guiding them to discover it teaches them the reasoning process
- Interview success requires being able to think out loud under pressure — not just recall facts

### Hint System (Progressive Disclosure)

For drill problems, hints are tiered — users choose when to reveal them:

```
Level 1 Hint (costs 5 XP): "What's the bottleneck if 1M users request the same trending URL simultaneously?"

Level 2 Hint (costs 10 XP): "Think about caching — but at which layer? Browser, CDN, or application?"

Level 3 Hint (costs 20 XP): "The model answer uses a two-tier cache: CDN for popular URLs (top 0.1%) 
                             and in-memory Redis for the long tail."
```

Hints cost XP to create a meaningful trade-off: users who rely on hints learn less and earn less. This is by design.

---

## Model Architecture (LLM Selection)

### Tiered Model Strategy

Not every AI interaction requires the most powerful model. Cost and latency vary 10x across tiers.

| Interaction | Model | Why | Latency | Cost/1K |
|-------------|-------|-----|---------|---------|
| Architecture evaluation (deep critique) | Claude Sonnet | Best structured reasoning, calibrated feedback | 3–8s | $0.015 |
| Hint generation | Claude Haiku | Simple, templated, cost-critical | 500ms | $0.00025 |
| Quiz question generation | Claude Haiku | Structured output, low complexity | 800ms | $0.00025 |
| Socratic tutor chat | Claude Sonnet | Nuanced, multi-turn, must not confuse learner | 2–5s | $0.015 |
| Problem generation (background) | Claude Opus | Highest quality, run offline nightly | 15–30s | $0.075 |

**Cost at 100K users:**
- Assume 20% of users use AI evaluation daily (20K evaluations/day)
- Average evaluation: ~2,000 input tokens + 800 output tokens
- Daily cost: 20,000 × (2,000 × $0.003 + 800 × $0.015) / 1,000 = **$360/day = $10,800/month**

This is the largest single cost line. Managed with:
1. **Prompt caching:** System prompt + rubric = ~1,500 tokens, cached by Anthropic API (90% discount on cached tokens)
2. **Response caching:** Identical problems with similar answers get partial cache hits via fuzzy matching
3. **Rate limiting:** Free tier users get 3 AI evaluations/day; Premium get unlimited

---

## Evaluation Quality Assurance

### The Calibration Problem

The AI can give confident-sounding feedback that's wrong. For a learning platform, this is catastrophic — users will internalize bad mental models.

**How we ensure quality:**

**1. Expert-written model solutions as ground truth**
Every problem has a human-written model answer. The LLM evaluates against this, not from memory. RAG grounds the response in verified content.

**2. Evaluation of the evaluator**
A sample of AI feedback is reviewed weekly by human experts. We track:
- False positives: AI praised a wrong approach
- False negatives: AI penalized a valid alternative approach
- Hallucinated citations: AI claimed a company does X when they don't

**3. Consistency testing**
We run the same answer through the evaluator 5 times. Variance in scores >10 points flags a calibration issue. Good evaluations should be deterministic (temperature = 0 for evaluation calls).

**4. User feedback signal**
Users can flag: "This feedback seems wrong." Flagged evaluations are reviewed within 48 hours. A user who flags 3 correct evaluations loses flagging privileges.

**5. Shadow mode for prompt changes**
Any prompt change runs in shadow mode for 48 hours: new prompt evaluates the same answers as the old prompt without showing results to users. If score distributions shift by >5%, human review is required before deployment.

---

## Personalization Loop

The AI tutor improves its feedback based on what users actually struggle with:

```
User submits architecture
    │
    ▼
AI evaluates → structured feedback
    │
    ▼
User completes study recommendations
    │
    ▼
User re-attempts same or similar problem
    │
    ▼
AI evaluates again → compare to previous score
    │
    ▼
If score improved on flagged dimension → "Gap closed" signal
If score did not improve → escalate to more targeted content
    │
    ▼
Update user's concept_mastery[dimension] = new_score
```

Over time, the system builds a per-user map of which dimensions are weak, which study content actually closes those gaps, and how long it takes. This data trains better recommendation models for study content sequencing.

---

## Privacy and Trust

**User answers are never used to train models** — this is a hard promise. Users are submitting their thinking, career preparation work, and potentially proprietary ideas. We do not send this data to any model training pipeline.

**Data retention:**
- AI evaluation inputs/outputs retained for 90 days (user can view their history)
- After 90 days, purged from AI logs (progress scores retained in DB)
- Users can delete all their AI interaction history at any time

**Third-party model usage:**
- Anthropic and OpenAI are our LLM providers
- User content is sent to their APIs for inference only
- No training data agreements — standard inference API usage
- Disclosed in Privacy Policy and Terms of Service
