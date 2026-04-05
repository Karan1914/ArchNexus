# GenAI System Design: AI Search Engine (Perplexity-style)

## What Makes an AI Search Engine Different

A traditional search engine (Google) returns a ranked list of links. The user must read multiple pages to synthesize an answer.

An AI search engine:
1. Accepts a natural language query
2. Searches the web in real time
3. Reads and synthesizes multiple sources
4. Returns a direct, cited answer
5. All in under 3 seconds

**Reference systems:** Perplexity AI, Bing Chat (Copilot), Google AI Overviews, You.com

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          USER QUERY                                  │
│              "What are the latest developments in fusion energy?"    │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    QUERY UNDERSTANDING                               │
│                                                                      │
│  - Query classification: factual / opinion / how-to / current events│
│  - Query decomposition: complex queries split into sub-queries       │
│  - Query expansion: add synonyms, technical terms                    │
│  - Intent detection: search type (news, academic, general)           │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    PARALLEL RETRIEVAL                                │
│                                                                      │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │
│  │   WEB SEARCH     │  │   KNOWLEDGE      │  │    SPECIALIZED   │  │
│  │   (Real-time)    │  │   BASE (RAG)     │  │    INDEX         │  │
│  │                  │  │                  │  │  (Academic,      │  │
│  │  Bing / Google   │  │  Proprietary     │  │   News, Code)    │  │
│  │  Search API      │  │  documents       │  │                  │  │
│  └────────┬─────────┘  └────────┬─────────┘  └────────┬─────────┘  │
│           └────────────────┬────┘                      │            │
│                            └──────────────┬────────────┘            │
└───────────────────────────────────────────┼────────────────────────┘
                                            │
                                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    PAGE PROCESSING                                   │
│                                                                      │
│  For each retrieved URL:                                             │
│  1. Fetch page content (headless browser or scraper)                 │
│  2. Extract main content (remove nav, ads, boilerplate)              │
│  3. Detect language, translate if needed                             │
│  4. Extract key facts, statistics, quotes                            │
│  5. Compute relevance score to original query                        │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    SOURCE RANKING & SELECTION                        │
│                                                                      │
│  Score each source by:                                               │
│  - Domain authority (Wikipedia > personal blog)                      │
│  - Content relevance (semantic similarity to query)                  │
│  - Recency (news queries favor recent sources)                       │
│  - Factual consistency (cross-source agreement)                      │
│                                                                      │
│  Select top 5–10 sources for context window                         │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    LLM SYNTHESIS                                     │
│                                                                      │
│  Prompt: "Based on these sources, answer: [query]                    │
│  Cite every claim. If sources disagree, note the disagreement.       │
│  Sources: [source 1] [source 2] ... [source 10]"                    │
│                                                                      │
│  Output: Streamed answer with inline citations [1][2][3]            │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    FOLLOW-UP GENERATION                              │
│                                                                      │
│  Generate 3–5 suggested follow-up questions                          │
│  (Keeps users in the conversation, increases session depth)          │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Component Breakdown

### 1. Query Understanding

**Query classification matters** because different query types need different handling:

| Query Type | Example | Strategy |
|-----------|---------|---------|
| Factual | "What is the capital of France?" | Quick web lookup, confident answer |
| Current events | "What happened with SVB?" | Prioritize news sources, recency signal |
| How-to | "How do I fix a git merge conflict?" | Technical sources, code formatting |
| Comparison | "Python vs. Go for backend?" | Multiple perspectives, balanced |
| Opinion | "Is React or Vue better?" | Aggregate expert opinions, acknowledge debate |
| Local | "Best coffee near me" | Requires location context |

**Query decomposition:**
```
Complex query: "What are the implications of the EU AI Act for US companies building LLMs?"

Decomposed into:
  Sub-query 1: "EU AI Act key provisions"
  Sub-query 2: "EU AI Act applicability to non-EU companies"  
  Sub-query 3: "LLM regulation requirements EU AI Act"
  Sub-query 4: "Compliance requirements AI systems EU"

Each sub-query runs in parallel → results merged into unified answer
```

### 2. Web Crawler / Indexer

Perplexity and similar systems use a combination of:
- **Bing/Google Search API:** Returns top 10–20 URLs for a query (licensed access)
- **Proprietary crawler:** Continuously crawls popular domains to maintain fresh cache
- **Real-time fetch:** For breaking news, fetch pages in real time per query

**Page parsing:**
```python
def extract_content(url: str) -> str:
    html = fetch_url(url)
    # Remove boilerplate: navigation, ads, scripts, comments
    main_content = trafilatura.extract(html)
    # Normalize: fix encoding, strip extra whitespace
    return clean_text(main_content)
```

**Extractors:**
- `trafilatura` — state of the art for main content extraction
- `newspaper3k` — good for news articles
- `readability-lxml` — Mozilla's algorithm, good general purpose

### 3. Source Credibility Scoring

Not all web sources are equal. A weight system:

```python
def source_authority_score(url: str) -> float:
    domain = extract_domain(url)
    
    # Tier 1: Academic/gov/major news (score: 0.9-1.0)
    if domain in TRUSTED_DOMAINS:  # arxiv.org, .gov, nytimes.com, etc.
        return 0.95
    
    # Tier 2: Wikipedia, major reference sites (score: 0.8-0.9)
    if domain == "wikipedia.org":
        return 0.85
    
    # Tier 3: Industry publications, tech blogs (score: 0.6-0.8)
    if domain in INDUSTRY_DOMAINS:
        return 0.70
    
    # Tier 4: Unknown domains (score: 0.3-0.6)
    return 0.45
```

**Factual consistency check:** If 5 sources agree on a fact but 1 source contradicts, the contradicting source gets penalized. The LLM is instructed to note disagreements.

### 4. Prompt Design for Synthesis

```
SYSTEM:
You are an AI assistant that answers questions based on provided web sources.
Rules:
- Answer based ONLY on the provided sources
- Cite every factual claim using [1], [2] etc.
- If sources contradict each other, mention both perspectives
- If you don't know something, say "I couldn't find information on this"
- Be concise but comprehensive
- Today's date is {current_date}

SOURCES:
[1] {source_1_title} ({source_1_url}):
{source_1_content}

[2] {source_2_title} ({source_2_url}):
{source_2_content}

...

USER QUESTION: {query}

Please provide a comprehensive answer with citations.
```

### 5. Streaming Architecture

Users see tokens appear in real time. This requires Server-Sent Events (SSE):

```
Client ←──── SSE stream ──── API Gateway ←──── LLM (token by token)
                                   │
                    While waiting for LLM:
                    - Citations panel is pre-populated (sources already fetched)
                    - Source thumbnails are loaded in parallel
                    - Follow-up questions generated in background
```

**Two-phase streaming:**
1. **Sources appear instantly** (before LLM starts) — user sees sources while answer generates
2. **Answer streams token by token** — immediate perceived progress

---

## Latency Optimization

### Target: First byte in < 1 second, full answer in < 5 seconds

**Timeline breakdown:**
```
T=0ms:    User submits query
T=50ms:   Query understanding + decomposition
T=50ms:   [Parallel] Web search API calls fired (3 parallel calls)
T=200ms:  Web search results return (top 20 URLs)
T=200ms:  [Parallel] Start fetching + parsing top 5 URLs
T=500ms:  Page content extracted, source ranking done
T=500ms:  [Parallel] Sources panel rendered in UI ← USER SEES SOURCES
T=500ms:  LLM prompt assembled, inference begins
T=1000ms: First tokens of answer streaming to user ← USER SEES ANSWER START
T=4000ms: Full answer complete
T=4200ms: Follow-up questions generated and shown
```

**Latency reduction techniques:**
- Prefetch popular query results during low-traffic periods
- Cache web page content for frequently referenced URLs (1-hour TTL)
- Use faster/smaller LLM for query classification
- Speculative prefetching: start fetching likely URLs before query understanding completes
- Edge deployment: deploy query processing near users (multiple global PoPs)

---

## Index Architecture for Scale

Perplexity processes ~100M queries/month. At this scale:

### Tiered Index
```
Tier 1: Real-time Web Search (always fresh, higher latency)
  - API call to Bing/Google
  - Used when: recent events, news queries
  - Latency: 300-500ms

Tier 2: Pre-crawled Cache (hours to days old, lower latency)
  - Proprietary crawler indexes top 1B URLs
  - Stored in Elasticsearch + Vector DB
  - Used when: stable knowledge queries
  - Latency: 50-100ms

Tier 3: Knowledge Base (curated, static, lowest latency)
  - Wikipedia, key reference sources, proprietary data
  - Pre-embedded, in vector DB
  - Used when: factual knowledge questions
  - Latency: 10-20ms
```

### Freshness Management
```
News articles: Crawled every 15 minutes
Popular Wikipedia pages: Crawled daily
Government sites: Crawled daily
Random web pages: Crawled weekly
Low-quality domains: Not crawled
```

---

## Evaluation

### Query-level Metrics

| Metric | Measurement | Target |
|--------|-------------|--------|
| Answer correctness | Human raters (% factually correct) | >95% |
| Citation accuracy | % citations that actually support claim | >90% |
| Source quality | Avg domain authority of cited sources | >70/100 |
| Hallucination rate | % unsupported claims in output | <5% |
| Answer completeness | Does answer fully address query? | Human rating >4/5 |
| Latency P90 | First token time | <1.5s |

### Automated Evaluation
```python
# Using LLM-as-judge for scale
def evaluate_answer(query, answer, sources):
    judge_prompt = f"""
    Query: {query}
    Answer: {answer}
    Sources: {sources}
    
    Rate the answer on:
    1. Factual accuracy (1-5): Is every claim supported by the sources?
    2. Completeness (1-5): Does the answer fully address the query?
    3. Citation quality (1-5): Are claims properly attributed?
    4. Hallucination (yes/no): Does the answer contain unsupported claims?
    
    Respond in JSON.
    """
    return llm_judge.evaluate(judge_prompt)
```

---

## Monetization and Cost Optimization

### Cost Structure
- Web search API: ~$5–15 per 1,000 queries
- LLM tokens: ~$5–20 per 1M output tokens
- Infrastructure (compute, storage, bandwidth): Variable

**Average cost per query (Perplexity-class system): ~$0.01–0.05**

### Optimization Strategies

| Strategy | Cost Reduction |
|----------|---------------|
| Cache frequent queries | 30–50% query cost reduction |
| Use smaller LLM for simple queries | 70–80% LLM cost reduction |
| Limit search results (5 vs. 10 URLs) | 30% page processing cost |
| Compress web content before context | 20–30% token reduction |
| Query deduplication (near-duplicate detection) | 10–20% overall cost |

### Revenue Model
- **Free tier:** Limited queries/day, slower response
- **Pro ($20/month):** Unlimited queries, faster, longer context
- **Enterprise:** API access, custom integrations, SLA guarantees
- **Search API:** B2B revenue selling search infrastructure to other products
