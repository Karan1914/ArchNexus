# Workflow: Add New Content

## Objective
Add a new lesson, case study, quiz question, or problem to the platform.

## Content Types

| Type | Location | XP | Est. Time |
|------|----------|----|-----------|
| `lesson` | `Deliverables/` or S3 | 20 | 5–15 min |
| `case_study` | `Deliverables/case_studies/` | 30 | 10–20 min |
| `problem` | inline in DB via admin | 25 | 20–40 min |
| `quiz_question` | auto-generated or manual | 5 | 2 min |
| `exercise` | inline in DB via admin | 15 | 10–20 min |

---

## Adding a Case Study (most common)

### 1. Write the content

Create a new `.md` file in `Deliverables/case_studies/`. Follow the case study template:

```markdown
# Company: What They Built

## Business Problem
[Metrics at stake, why this matters]

## Scale Assumptions
- DAU: X million
- RPS: X reads, X writes
- SLA: 99.X% availability, Xms P99

## Why the Naive Solution Fails
[What breaks at scale]

## The Architecture
[Diagram + explanation of each component]

## Key Technical Decisions
1. **Why [tech]**: [reasoning + tradeoff]
2. ...

## Interview Insights
- Strong answer: [specific differentiator]
- Weak answer: [common mistake]

## Related Interview Questions
1. ...
```

Use `Deliverables/case_studies/netflix_recommendation.md` as a reference example.

### 2. Seed it into the database

```bash
python tools/seed_content.py
```

The script detects new files (slug-based deduplication) and inserts only new ones.
It also auto-generates 3 placeholder quiz questions per case study.

### 3. Generate embeddings (if Pinecone is set up)

```bash
python tools/generate_embeddings.py
```

This makes the new content retrievable by the AI evaluator for RAG context.

---

## Adding a Quiz Question Manually

Insert directly into PostgreSQL:

```sql
INSERT INTO content_items (slug, type, track, level, title, xp_reward, estimated_minutes, metadata)
VALUES (
  'quiz-consistent-hashing-001',
  'quiz_question',
  'system_design',
  'intermediate',
  'When would you use consistent hashing over a simple modulo approach?',
  5,
  2,
  '{
    "options": [
      "When the number of servers never changes",
      "When adding/removing servers should minimize key remapping",
      "When you need strong consistency guarantees",
      "When you have fewer than 10 servers"
    ],
    "correct_index": 1,
    "explanation": "Consistent hashing maps only K/N keys on average when a server is added/removed (where K=keys, N=servers), vs. a full re-shuffle with modulo hashing."
  }'
);
```

---

## Content Quality Checklist

Before seeding, verify:
- [ ] All technical facts are sourced (link to engineering blog or paper)
- [ ] Scale numbers are realistic (cross-check with public data)
- [ ] At least one "why not X" decision is explained
- [ ] No hallucinated technology facts (e.g., "Netflix uses Kafka for X" — verify first)
- [ ] Concept tags are added (helps spaced repetition targeting)

---

## Updating Existing Content

Currently, content is keyed by slug. To update:

```sql
UPDATE content_items
SET content_body = $new_body, updated_at = NOW()
WHERE slug = 'your-slug-here';
```

Then re-run `generate_embeddings.py` to refresh Pinecone vectors.
