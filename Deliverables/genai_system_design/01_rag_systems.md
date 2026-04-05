# GenAI System Design: RAG Systems (Retrieval-Augmented Generation)

## What is RAG and Why It Exists

**The core problem with vanilla LLMs:**
1. **Knowledge cutoff:** GPT-4's training data ends at a fixed date. It cannot answer questions about events after that date.
2. **Hallucination:** LLMs confidently generate false information when they don't know the answer.
3. **Private data:** LLMs don't know about your company's internal documents, customer data, or proprietary knowledge.
4. **Context window limits:** You can't fit 10,000 documents into a prompt.

**RAG solution:** Instead of asking the LLM to recall from training memory, retrieve relevant documents in real time and inject them into the prompt as context. The LLM then synthesizes an answer from the retrieved evidence.

```
User query
    │
    ▼
Retrieve relevant documents from knowledge base
    │
    ▼
Inject documents into prompt: "Based on these documents: [...] Answer: [query]"
    │
    ▼
LLM generates answer grounded in retrieved evidence
```

---

## System Architecture

### Full RAG Pipeline

```
┌─────────────────────────────────────────────────────────────────────┐
│                    INGESTION PIPELINE (Offline)                      │
│                                                                      │
│  Raw Documents (PDF, HTML, DOCX, Markdown, code, email)              │
│         │                                                            │
│         ▼                                                            │
│  Document Loader (parse, clean, extract structure)                   │
│         │                                                            │
│         ▼                                                            │
│  Chunking Engine (split into semantic units)                         │
│         │                                                            │
│         ▼                                                            │
│  Embedding Model (text → dense vector, e.g., OpenAI ada-002)         │
│         │                                                            │
│         ▼                                                            │
│  Vector Database (store vector + document metadata)                  │
│  (Pinecone / Weaviate / Qdrant / pgvector)                          │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                     QUERY PIPELINE (Online)                          │
│                                                                      │
│  User Query                                                          │
│         │                                                            │
│         ▼                                                            │
│  Query Preprocessing                                                 │
│  - Query expansion (add synonyms, rephrase)                          │
│  - Query classification (route to right index)                       │
│         │                                                            │
│         ▼                                                            │
│  Query Embedding (same model as ingestion)                           │
│         │                                                            │
│         ▼                                                            │
│  Hybrid Retrieval                                                    │
│  ┌───────────────────┐    ┌──────────────────────────┐             │
│  │  Dense Retrieval  │    │  Sparse Retrieval (BM25) │             │
│  │  (semantic search)│    │  (keyword/exact match)   │             │
│  └───────────┬───────┘    └────────────┬─────────────┘             │
│              └────────────┬────────────┘                            │
│                           ▼                                          │
│                    Reciprocal Rank Fusion (RRF)                      │
│                    (combine semantic + keyword results)              │
│                           │                                          │
│                           ▼                                          │
│                    Re-ranker (cross-encoder)                         │
│                    (more accurate relevance scoring)                 │
│                           │                                          │
│                           ▼                                          │
│                    Top-K documents selected                          │
│                           │                                          │
│                           ▼                                          │
│                    Prompt Assembly                                    │
│                    [system prompt + retrieved docs + user query]     │
│                           │                                          │
│                           ▼                                          │
│                    LLM Generation (GPT-4, Claude, Llama)            │
│                           │                                          │
│                           ▼                                          │
│                    Response + Citations                              │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Component Deep Dives

### 1. Document Chunking Strategy

**Why chunking matters:** Documents are too long to embed as a unit (embeddings lose specificity for long texts). But chunks too small lose context.

**Chunking strategies:**

| Strategy | Description | Best For |
|----------|-------------|---------|
| Fixed-size chunking | Split every N characters (e.g., 512 chars) | Simple baseline |
| Sentence chunking | Split on sentence boundaries | General text |
| Recursive character splitting | Split on paragraphs → sentences → words | Default best practice |
| Semantic chunking | Use embedding similarity to identify topic boundaries | High quality |
| Document-structure-aware | Split on headings, sections (Markdown/HTML-aware) | Structured docs |

**Chunk size tradeoffs:**
- Small chunks (128 tokens): High precision retrieval, but lose surrounding context
- Large chunks (1024 tokens): More context, but embedding captures less specific signal
- **Recommended default:** 512 tokens with 50-token overlap between adjacent chunks

**Parent-child chunking (advanced):**
- Index small chunks (256 tokens) for precise retrieval
- When retrieved, return the parent chunk (1024 tokens) for full context
- Best of both worlds: precise retrieval + rich context

### 2. Embedding Models

| Model | Dimensions | Strengths | Cost |
|-------|-----------|-----------|------|
| OpenAI ada-002 | 1,536 | Strong general performance, hosted | $0.0001/1K tokens |
| OpenAI text-embedding-3-large | 3,072 | Best OpenAI model | $0.00013/1K tokens |
| Cohere embed-english-v3 | 1,024 | Strong retrieval-focused | Similar to OpenAI |
| BGE-large-en (open source) | 1,024 | Excellent for open-source stacks | Free (self-hosted) |
| E5-mistral-7b | 4,096 | State-of-the-art open source | Free (GPU required) |

**Key principle:** The embedding model used at ingestion time must be the same model used at query time. If you change embedding models, you must re-embed the entire corpus.

### 3. Vector Databases

| Database | Best For | Key Feature |
|----------|---------|-------------|
| Pinecone | Managed, production, scale | Fully managed, metadata filtering |
| Weaviate | Complex filtering, multi-modal | GraphQL interface, hybrid search |
| Qdrant | Performance, open-source | Written in Rust, fast |
| Chroma | Prototyping, local dev | Simple API, embedded |
| pgvector | Postgres shops | Runs in existing Postgres DB |
| FAISS | Self-hosted, max performance | Meta's library, no persistence |

**ANN Algorithm choices:**
- **HNSW (Hierarchical NSW):** Best recall/speed tradeoff, industry standard
- **IVF (Inverted File Index):** More efficient for very large indices (1B+ vectors)
- **PQ (Product Quantization):** Compress vectors for memory efficiency (some recall loss)

### 4. Hybrid Search

Pure dense retrieval (semantic search) misses exact keyword matches. Pure sparse retrieval (BM25) misses semantic synonyms. Hybrid = best of both.

```python
# Dense retrieval score (cosine similarity)
dense_score = cosine_similarity(query_embedding, doc_embedding)

# Sparse retrieval score (BM25)
sparse_score = bm25(query_terms, doc_terms)

# Reciprocal Rank Fusion (RRF)
# For each document, combine its rank from each retrieval method
rrf_score = 1/(k + dense_rank) + 1/(k + sparse_rank)  # k=60 default

# Sort by rrf_score → return top-K
```

### 5. Re-ranking (Critical for Quality)

After hybrid retrieval returns top-50 candidates, a **cross-encoder re-ranker** scores each (query, document) pair jointly. This is more accurate than embedding similarity but too slow to run on millions of documents.

```
Bi-encoder (first pass): query → embedding, doc → embedding
  Distance computation: fast (vector math)
  Accuracy: moderate (embeddings are compressed representations)

Cross-encoder (re-ranker): [query + doc] → relevance score
  Joint attention over both: accurate (model "sees" full context)
  Compute: expensive — must process N documents × full sequence length
  Acceptable at re-ranking top 50 candidates
```

**Top re-ranking models:**
- `cross-encoder/ms-marco-MiniLM-L-6-v2` (open source, fast)
- Cohere Rerank API (hosted, strong)
- Jina Reranker (hosted or self-hosted)

---

## Prompt Assembly

### Context Window Budget Management
```
Total context window: 128,000 tokens (GPT-4 Turbo)
  - System prompt: 500 tokens
  - Conversation history: 2,000 tokens
  - Retrieved documents: 10,000 tokens (20 × 500-token chunks)
  - User query: 500 tokens
  - Response buffer: 2,000 tokens
  Total: 15,000 tokens (well within 128K)
```

### Citation Grounding
```
System prompt structure:
"You are a helpful assistant. Answer the user's question based ONLY on the 
provided context documents. If the answer is not in the documents, say 
'I don't have information on that in my knowledge base.'

For each claim, cite the source document using [Source N] notation.

Context documents:
[Source 1]: {chunk_1_text}
[Source 2]: {chunk_2_text}
...
[Source 10]: {chunk_10_text}

User question: {user_query}"
```

---

## Evaluation (RAGAS Framework)

| Metric | Measures | How |
|--------|---------|-----|
| Faithfulness | Are claims grounded in retrieved docs? | LLM evaluates if each claim is supported |
| Answer Relevance | Does answer address the question? | Embed question + answer, measure similarity |
| Context Precision | Are retrieved docs actually relevant? | LLM rates retrieved docs for relevance |
| Context Recall | Were relevant docs retrieved? | Compare retrieved vs. ground-truth docs |

**Human evaluation (sampling):**
- Sample 100 queries weekly
- Human raters score: factual accuracy, completeness, citation accuracy
- Target: >90% factual accuracy, <5% hallucination rate

---

## Advanced RAG Patterns

### HyDE (Hypothetical Document Embeddings)
**Problem:** User query ("What causes inflation?") has very different embedding from a textbook answer ("Inflation is caused by...").

**Solution:** 
1. Ask LLM to generate a hypothetical answer to the query
2. Embed the hypothetical answer (not the query)
3. Use that embedding for retrieval (finds more relevant docs)

```python
hypothetical_answer = llm.generate(f"Write a detailed answer to: {query}")
retrieval_embedding = embed(hypothetical_answer)  # More doc-like embedding
results = vector_db.search(retrieval_embedding)
```

### RAPTOR (Recursive Abstractive Processing for Tree-Organized Retrieval)
For large document sets, build a tree of summaries:
- Leaf nodes: raw document chunks
- Internal nodes: summaries of clusters of chunks
- Root: high-level summary of the entire corpus

At query time, retrieve at multiple levels of abstraction. Broad questions match high-level summaries; specific questions match leaf chunks.

### Agentic RAG
Instead of a single retrieval step, use an agent to perform multi-step retrieval:
```
Query: "Compare the fraud detection approaches at Stripe and Braintree"
Agent step 1: Search for "Stripe fraud detection"
Agent step 2: Search for "Braintree fraud detection"  
Agent step 3: Search for "comparison fraud detection fintech"
Agent step 4: Synthesize results from all 3 searches into comparison
```

---

## Cost Optimization

| Strategy | Savings | Tradeoff |
|----------|---------|---------|
| Cache embedding results for repeated queries | 30–50% | Stale cache if documents updated |
| Use cheaper embedding model (BGE vs. ada-002) | 90% | Slight quality reduction |
| Reduce chunk count retrieved (top-5 vs. top-10) | 30% in tokens | May miss relevant context |
| Use smaller LLM for simple queries | 80% | Quality reduction |
| Prompt caching (system prompt + docs) | 50% | Only works for identical system prompts |
| Batch embedding at ingestion (not real-time) | 50% | Only for offline ingestion |

---

## Guardrails

### Input Guards
- **PII detection:** Never log user queries containing PII (SSN, credit card, health info)
- **Prompt injection detection:** Check if user query attempts to override system instructions
- **Content filtering:** Block queries for harmful content before processing

### Output Guards
- **Hallucination detection:** LLM-as-judge verifies each factual claim against retrieved docs
- **Source citation validation:** Ensure cited source IDs exist and match the claim
- **Confidence scoring:** If retrieval relevance scores are all low → respond with "I don't have information on this" rather than hallucinating

### Out-of-scope handling
```python
if max(retrieval_scores) < relevance_threshold:
    return "I don't have information about this topic in my knowledge base."
else:
    return llm_generate(prompt_with_retrieved_docs)
```
