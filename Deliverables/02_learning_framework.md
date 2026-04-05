# Section 2 — Learning Framework

## Overview

Three tracks. Four levels each. Every level contains: concepts taught, interview problems, architecture exercises, and real company case studies.

**Progression logic:**
- Users start with a diagnostic assessment to place into the right level
- Each level requires ~40–60 hours of practice to complete
- XP gates unlock the next level (see Gamification section)
- Tracks are independent — an ML Engineer can be Advanced in Track 2 and Beginner in Track 3

---

# TRACK 1 — SYSTEM DESIGN

## Level 1: Beginner

### Concepts Taught
- What is system design? Why it matters at scale
- CAP theorem: Consistency, Availability, Partition Tolerance — you can only have 2
- Latency vs. throughput tradeoffs
- DNS resolution and how a request reaches a server
- Load balancing: Round robin, least connections, IP hash, weighted
- Caching: Browser cache, CDN, in-memory cache (Redis/Memcached), cache invalidation strategies (TTL, LRU, write-through, write-back)
- CDN architecture: Edge nodes, origin servers, cache hit ratio
- HTTP vs HTTPS, REST vs WebSocket
- Vertical vs. horizontal scaling
- Stateless vs. stateful services
- SQL vs NoSQL: When to use each, tradeoffs

### Interview Problems
1. Design a URL shortener (TinyURL) — focuses on ID generation, redirection, analytics
2. Design a pastebin service — focuses on storage, expiry, retrieval
3. Design a rate limiter — focuses on token bucket, sliding window, Redis counters
4. Design a web crawler — focuses on BFS/DFS, politeness, deduplication
5. Design a simple key-value store — focuses on in-memory storage, persistence, replication

### Architecture Exercises
1. Draw the full request lifecycle from browser to database for a simple read
2. Design a cache layer for a read-heavy blog platform
3. Choose SQL vs NoSQL for 3 different use cases: e-commerce cart, social profile, time-series metrics

### Case Studies
- **Wikipedia**: How does Wikipedia serve 20B pageviews/month with 600 servers? (Varnish cache, MariaDB, minimal infrastructure philosophy)
- **GitHub**: How does GitHub scale git operations? (Gitaly, Consul, load balancing across repo servers)

---

## Level 2: Intermediate

### Concepts Taught
- Consistent hashing: Virtual nodes, replication factor, hotspot prevention
- Database sharding: Horizontal partitioning, shard key selection, cross-shard queries
- Database replication: Primary-replica, multi-primary, synchronous vs. asynchronous
- Message queues: Kafka, RabbitMQ, SQS — producers, consumers, consumer groups, at-least-once vs. exactly-once
- Distributed caching: Redis Cluster, cache stampede, thundering herd problem
- Rate limiting at scale: Distributed rate limiter with Redis, sliding window counters
- API gateway patterns: Authentication, rate limiting, request routing, circuit breaking
- Service discovery: Consul, Kubernetes DNS, client-side vs. server-side discovery
- Circuit breakers and retry logic: Exponential backoff, jitter
- Data partitioning strategies: Range partitioning, hash partitioning, directory-based

### Interview Problems
1. Design Twitter / X timeline — push model, pull model, hybrid model tradeoffs
2. Design a distributed cache (like Redis) — consistent hashing, eviction policies, persistence
3. Design a notification system — fan-out at scale, push vs. pull, delivery guarantees
4. Design a ride-sharing app backend — matching, real-time location, pricing, state machine
5. Design a distributed job scheduler — cron at scale, at-least-once execution, leader election

### Architecture Exercises
1. Design the sharding strategy for a social network with 500M users — what's the shard key?
2. Model the message queue topology for an order processing system with 3 downstream consumers
3. Design a rate limiter that works across 100 API gateway nodes with <5ms overhead

### Case Studies
- **Discord**: How Discord scaled to 10M concurrent users (message fan-out, Cassandra for message storage, Redis for presence)
- **Slack**: How Slack handles 10M DAU with real-time messaging (Channel sharding, Flannel edge cache, WebSocket management)

---

## Level 3: Advanced

### Concepts Taught
- Distributed transactions: 2-phase commit (2PC), saga pattern (choreography vs. orchestration)
- Consensus algorithms: Raft (leader election, log replication), Paxos overview
- Event sourcing and CQRS: Commands vs. queries, event log as source of truth
- Conflict-free replicated data types (CRDTs): Counters, sets, last-write-wins registers
- Distributed locks: Redlock, ZooKeeper-based locks, fencing tokens
- Global deployments: Active-passive vs. active-active, data sovereignty, latency-based routing
- Time and ordering in distributed systems: Logical clocks, vector clocks, Lamport timestamps
- Observability: Distributed tracing (Jaeger, Zipkin), structured logging, metrics (Prometheus/Grafana)
- Service mesh: Istio, Envoy sidecar, mTLS, traffic shaping
- Backpressure and flow control: Token buckets at the service layer

### Interview Problems
1. Design Google Docs collaborative editing — operational transformation, conflict resolution, real-time sync
2. Design a distributed search engine — inverted index, sharding, relevance ranking, crawler pipeline
3. Design a global payment processing system — consistency guarantees, idempotency, fraud detection integration
4. Design a hotel booking system — distributed inventory, double-booking prevention, overbooking strategy
5. Design a live streaming platform — ingest pipeline, transcoding, CDN distribution, chat at scale

### Architecture Exercises
1. Implement the saga pattern for a flight booking: reserve seat → charge card → issue ticket — handle each failure mode
2. Design the consistency model for a global inventory system: which operations need strong consistency vs. eventual?
3. Build an observability stack for a 50-microservice system — what do you instrument, store, alert on?

### Case Studies
- **Airbnb**: Distributed inventory and booking consistency (Saga pattern, idempotency keys, the "double booking" problem)
- **Stripe**: Payment processing reliability (Idempotency, eventual consistency, reconciliation jobs)

---

## Level 4: Expert

### Concepts Taught
- Multi-region active-active architectures: Conflict resolution, geo-routing, data replication topology
- Zero-downtime database migrations: Expand-contract pattern, dual-write, online schema change
- Chaos engineering: Principles, fault injection, game days, Netflix Chaos Monkey approach
- Capacity planning: Traffic modeling, load testing, headroom calculation
- Cost engineering: Cloud cost optimization, spot instances, autoscaling policies
- SLO/SLA/SLI design: Error budgets, burn rates, alerting on burn rate
- Advanced Kafka: Exactly-once semantics, compacted topics, Kafka Streams, tiered storage
- eBPF and kernel-level networking for performance-critical systems
- Data mesh architecture: Domain ownership, data products, federated governance

### Interview Problems
1. Design the entire architecture for a system like Google Maps — geo-indexing, routing algorithms, real-time traffic, ETAs
2. Design a global content delivery system that serves 100PB of data — tiered caching, origin design, purge propagation
3. Design the infrastructure for a financial exchange — microsecond latency, matching engine, risk management
4. Design YouTube from scratch — upload pipeline, transcoding farm, recommendation, global delivery
5. Design an autonomous data platform (data mesh) for a 10,000-engineer company

### Architecture Exercises
1. Design a zero-downtime migration for a 10TB Postgres database to a sharded architecture
2. Run a chaos engineering game day: what failures do you inject in a ride-sharing system and what do you expect to break?
3. Design the SLO framework for a payment API: what SLIs do you measure, what's your error budget?

### Case Studies
- **Google**: Spanner — global consistent transactions across data centers (TrueTime, external consistency)
- **Amazon**: DynamoDB — single-digit millisecond reads at any scale (consistent hashing, vector clocks, eventual consistency with versioning)

---

# TRACK 2 — MACHINE LEARNING SYSTEM DESIGN

## Level 1: Beginner

### Concepts Taught
- The ML lifecycle: Problem framing → data collection → training → evaluation → deployment → monitoring
- Train/serve split: Why training infrastructure ≠ serving infrastructure
- Batch vs. online learning: When models retrain, how freshness affects performance
- Feature stores: What they are, why they exist, Feast/Tecton/Hopsworks overview
- Model registries: MLflow, W&B, versioning models like code
- Basic data pipelines: ETL vs. ELT, batch ingestion with Airflow
- Offline vs. online evaluation: Holdout sets, A/B test basics, business metrics vs. ML metrics
- Model serialization: ONNX, Pickle, TorchScript, SavedModel
- Serving basics: REST endpoints, latency SLAs for ML models

### Interview Problems
1. Design an ML system to detect spam emails — problem framing through deployment
2. Design a movie recommendation system for a small startup — batch recommendations, no real-time
3. Design an ML pipeline for credit scoring — data requirements, regulatory constraints, fairness
4. Build a content moderation classifier — precision/recall tradeoffs, human review integration
5. Design a customer churn prediction system — feature engineering, model selection, business integration

### Architecture Exercises
1. Draw the full ML lifecycle for a fraud detection system — label from which signal? train how often? serve how?
2. Design the feature store schema for a recommendation system with user, item, and context features
3. Choose between batch and online inference for 5 different use cases and justify each

### Case Studies
- **Airbnb Zipline**: How Airbnb built their feature store to eliminate training/serving skew
- **Uber Michelangelo**: Uber's internal ML platform — how they standardized the ML lifecycle for 200 teams

---

## Level 2: Intermediate

### Concepts Taught
- Online vs. offline inference: Latency requirements, model complexity tradeoffs
- Feature engineering at scale: PySpark transformations, feature pipelines, point-in-time joins
- A/B testing for ML models: Experiment design, statistical significance, novelty effects, switchback tests
- Multi-armed bandits: Epsilon-greedy, UCB, Thompson Sampling — when to use instead of A/B tests
- Model deployment patterns: Blue/green, canary, shadow mode
- Model monitoring: Data drift, concept drift, prediction drift, statistical tests (PSI, KS test)
- Training data pipelines: Label collection, weak supervision, data augmentation
- Embeddings: What they are, how they're trained, how they're used downstream
- Two-tower models: User embedding + item embedding for retrieval at scale

### Interview Problems
1. Design a real-time fraud detection system — sub-100ms latency, feature freshness, model updates
2. Design an ad click-through rate (CTR) prediction system — feature engineering, model serving, feedback loops
3. Design a search ranking system for an e-commerce site — query understanding, product ranking, personalization
4. Design a content feed ranking system (like Instagram) — multi-objective optimization, diversity, recency
5. Design the A/B testing infrastructure for an ML platform — experiment assignment, metric collection, analysis

### Architecture Exercises
1. Design the point-in-time join logic for a recommendation system — how do you prevent label leakage?
2. Model the feedback loop between a recommendation system and user behavior — where can it go wrong?
3. Design a canary deployment rollout for a fraud model — what signals trigger rollback?

### Case Studies
- **LinkedIn Voyager**: Feed ranking architecture — candidate generation, multi-pass scoring, diversity constraints
- **Netflix**: How Netflix uses multi-armed bandits for artwork personalization (contextual bandits, exploration vs. exploitation)

---

## Level 3: Advanced

### Concepts Taught
- Real-time feature engineering: Flink/Kafka Streams for streaming features, feature freshness SLAs
- Large-scale retrieval systems: Approximate nearest neighbor (ANN) search, FAISS, ScaNN, HNSW
- Retrieval-augmented ranking: Candidate generation → filtering → scoring → re-ranking pipeline
- Model distillation and compression: Knowledge distillation, quantization (INT8, FP16), pruning
- Multi-task learning: Shared representations, task-specific heads, gradient conflicts
- Causal inference for ML: Observational vs. interventional data, propensity scores, uplift modeling
- Hardware-aware ML: GPU/TPU optimization, batching strategies, KV cache for transformers
- ML fairness at scale: Disparate impact, calibration across groups, fairness-accuracy tradeoffs
- Feature interaction modeling: Wide & Deep, DCN, attention mechanisms for tabular data

### Interview Problems
1. Design YouTube's recommendation system end-to-end — candidate generation, ranking, post-ranking
2. Design a real-time personalization engine for an e-commerce homepage — latency <50ms, 10M users
3. Design the ML infrastructure for self-driving car perception — sensor fusion, model versioning, data labeling at scale
4. Design a hate speech detection system at Twitter/X scale — 500M tweets/day, multilingual, appeals process
5. Design a demand forecasting system for Amazon — hierarchical forecasting, uncertainty quantification, inventory integration

### Architecture Exercises
1. Design the retrieval layer for a 100M item recommendation system — what ANN algorithm, what index size, what latency SLA?
2. Build the multi-task ranking model for a feed that optimizes for click, like, comment, and share simultaneously
3. Design the retraining pipeline for a fraud model that must incorporate new fraud patterns within 24 hours

### Case Studies
- **Meta DLRM**: Deep Learning Recommendation Model — embedding table sharding, hybrid CPU/GPU serving
- **Google SmartReply**: Multi-pass ranking for email reply suggestions — distillation from large to small model

---

## Level 4: Expert

### Concepts Taught
- Continuous training at scale: Automated retraining triggers, data quality gates, model comparison frameworks
- ML platform architecture: Feature store + experiment tracking + model registry + serving platform as a unified system
- Distributed training: Data parallelism, model parallelism, pipeline parallelism, ZeRO optimizer
- Production ML reliability: Shadow mode scoring, gradual rollouts, kill switches, model performance SLOs
- Reinforcement learning in production: Reward design, exploration strategies, policy deployment, offline RL
- ML governance: Model cards, audit trails, explainability requirements, regulatory compliance (GDPR, EU AI Act)
- Cold start problems: New users, new items, cross-domain transfer, meta-learning approaches
- Two-sided marketplace ML: Optimizing for multiple principals (buyers + sellers), Nash equilibrium in ranking

### Interview Problems
1. Design the full ML platform for a company with 500 ML engineers — every layer from data ingestion to serving
2. Design the recommendation system for TikTok — why it works, what's different, how to replicate
3. Design an RL system for optimizing notification delivery — action space, reward, policy serving
4. Design the ML infrastructure for Google Ads — billions of predictions/second, real-time bidding, feedback latency
5. Design a machine learning system that can retrain and redeploy automatically without human intervention

### Architecture Exercises
1. Architect the ML platform for a 100-person ML team from scratch — what do you buy, what do you build?
2. Design the A/B testing framework that handles 500 simultaneous ML experiments — traffic allocation, metrics, winner declaration
3. Build the governance framework for ML models in a regulated financial institution — what documentation, what auditing?

### Case Studies
- **Spotify**: ML platform evolution — from notebooks to production (Luigi → Beam → custom feature platform)
- **Doordash**: ML platform (Sibyl) — unified feature, training, and serving for delivery ETA, fraud, recommendations

---

# TRACK 3 — GENERATIVE AI SYSTEM DESIGN

## Level 1: Beginner

### Concepts Taught
- Transformer architecture: Self-attention, multi-head attention, positional encoding, encoder vs. decoder
- Tokenization: BPE, SentencePiece, tiktoken — how text becomes numbers
- Autoregressive generation: How LLMs generate text token by token
- Prompt engineering fundamentals: Zero-shot, few-shot, chain-of-thought, instruction tuning
- Context window: What it is, why it limits, how models manage long contexts
- LLM APIs: OpenAI, Anthropic, Google — how to integrate, rate limits, cost structure
- Basic RAG: What retrieval-augmented generation is, why it exists, the three-step flow
- Embeddings for text: Cosine similarity, semantic search basics
- Hallucination: Why LLMs hallucinate, how to detect, how to mitigate

### Interview Problems
1. Design a customer support chatbot using an LLM — architecture, conversation memory, escalation
2. Design a document Q&A system (basic RAG) — ingestion pipeline, retrieval, generation
3. Design an AI writing assistant — prompt design, context management, output quality
4. Design a basic LLM-powered search engine — query expansion, retrieval, LLM re-ranking
5. Design a code generation tool — context limits, language handling, safety filtering

### Architecture Exercises
1. Design the ingestion pipeline for a RAG system that indexes 100,000 PDF documents
2. Build the conversation memory system for a chatbot — what context do you keep, what do you truncate?
3. Design the prompt template system for an app that needs 50 different LLM tasks

### Case Studies
- **Notion AI**: How Notion integrated LLMs for writing assistance — latency optimization, streaming responses
- **GitHub Copilot basic architecture**: Code context assembly, model selection, latency requirements

---

## Level 2: Intermediate

### Concepts Taught
- Vector databases: Pinecone, Weaviate, Qdrant, pgvector — indexing, similarity search, filtering
- Embedding models: OpenAI ada-002, sentence-transformers, BGE, Cohere — how to choose
- Advanced RAG: Chunking strategies, hybrid search, re-ranking, contextual compression
- Fine-tuning basics: When to fine-tune vs. prompt engineer, LoRA, PEFT, dataset requirements
- LLM evaluation: RAGAS metrics, human eval, LLM-as-judge, benchmark suites
- Streaming responses: Server-sent events (SSE), WebSocket streaming, partial rendering
- Cost optimization: Prompt caching, model tiering, output token limits, batching
- Guardrails: Input/output filtering, PII detection, harmful content prevention
- Tool use / function calling: How LLMs call external tools, the JSON schema pattern

### Interview Problems
1. Design a production RAG system for a 10M document enterprise knowledge base — chunking, indexing, retrieval
2. Design the evaluation framework for an LLM-powered product — what metrics, what human eval, what regressions?
3. Design a cost-optimized LLM serving system for 10M daily users — model tiering, caching, batching
4. Design an AI copilot for a SaaS product — context assembly, tool use, action execution
5. Design the fine-tuning pipeline for a domain-specific LLM — data collection, training, evaluation, deployment

### Architecture Exercises
1. Design the chunking strategy for a RAG system that ingests code repositories, PDFs, and Slack messages
2. Build the guardrails pipeline for a public-facing LLM application — what layers of protection?
3. Design the A/B testing framework for LLM prompt variations — how do you measure which prompt is better?

### Case Studies
- **Perplexity AI architecture**: How Perplexity does real-time web search + LLM synthesis — crawler, index, RAG pipeline
- **Intercom Fin**: How Intercom built their AI customer support agent — RAG over knowledge base, handoff logic

---

## Level 3: Advanced

### Concepts Taught
- LLM inference optimization: Continuous batching, KV cache, PagedAttention (vLLM), speculative decoding
- Multi-agent systems: Agent orchestration, tool selection, agent-to-agent communication, ReAct framework
- Long-context strategies: RAG vs. long context, sliding window attention, Mamba/state space models
- LLM serving infrastructure: Triton inference server, TensorRT-LLM, TGI (HuggingFace), model sharding
- Structured output generation: JSON mode, grammar-constrained decoding, Outlines
- Retrieval architectures: RAPTOR, HyDE (Hypothetical Document Embeddings), multi-vector retrieval
- Multimodal systems: Vision-language models, image + text RAG, document understanding pipelines
- Evaluation at scale: Automated red-teaming, model-based evaluation, regression benchmarks
- RLHF pipeline: Reward modeling, PPO training, constitutional AI principles

### Interview Problems
1. Design a multi-agent system for autonomous software engineering — planning, code generation, testing, debugging
2. Design the LLM inference infrastructure to serve GPT-4-class models at 10M requests/day
3. Design a real-time AI news summarization system — ingestion, relevance filtering, LLM pipeline, freshness
4. Design the evaluation pipeline for a production LLM — automated evals, human eval sampling, regression detection
5. Design a document intelligence platform for financial documents — OCR, structure extraction, Q&A, compliance

### Architecture Exercises
1. Design the KV cache management strategy for a serving system with 10,000 concurrent users
2. Build a multi-agent pipeline for research: one agent searches web, one analyzes, one writes — how do they coordinate?
3. Design the RLHF data collection system: how do you collect high-quality human preference data at scale?

### Case Studies
- **OpenAI ChatGPT infrastructure**: What we know — inference at scale, context window management, safety layers
- **Cursor AI**: How Cursor assembles code context for completions — file graph, AST parsing, relevance ranking

---

## Level 4: Expert

### Concepts Taught
- LLM pre-training infrastructure: Distributed training at trillion-token scale, data pipelines, checkpoint management
- Mixture of Experts (MoE): Sparse activation, routing, load balancing, inference implications
- Constitutional AI and alignment techniques: RLAIF, DPO, RLHF comparison, safety fine-tuning
- Model merging: SLERP, TIES, DARE — combining fine-tuned models
- Production GenAI reliability: Circuit breakers for LLM calls, fallback models, degraded modes
- Multi-tenant LLM serving: Isolation, fair queuing, priority lanes, per-tenant rate limiting
- Cost accounting at LLM scale: Token economics, model tiering strategy, ROI calculation
- LLM security: Prompt injection, jailbreaks, data extraction attacks, model inversion
- Autonomous agent reliability: Human-in-the-loop checkpoints, sandboxing, action reversibility

### Interview Problems
1. Design the entire infrastructure for training and serving a 70B parameter LLM — end to end
2. Design the safety system for a public LLM API — input classification, output filtering, abuse detection
3. Design a fully autonomous AI coding agent that can ship features to production — architecture, guardrails, oversight
4. Design the multi-tenant serving layer for an LLM API with 1,000 enterprise customers
5. Design the pre-training data pipeline for a frontier LLM — data sources, deduplication, quality filtering, mixing

### Architecture Exercises
1. Design the model weight sharding strategy for a 175B parameter model across 8 A100 nodes
2. Build the prompt injection defense system for an enterprise LLM API — detection, sanitization, audit logging
3. Design the cost optimization strategy to reduce LLM API costs by 50% without degrading quality

### Case Studies
- **Anthropic's Constitutional AI**: How RLAIF works, the red-teaming pipeline, harmlessness vs. helpfulness tradeoff
- **Google Gemini infrastructure**: What's public about multi-modal pre-training, TPU pod topology, serving at Google scale

---

## Diagnostic Assessment Structure

Users answer 15 questions covering:
- 5 System Design questions (beginner to expert)
- 5 ML System Design questions (beginner to expert)
- 5 GenAI questions (beginner to expert)

Based on scores, users are placed into specific levels per track. A user can be:
- Track 1: Advanced, Track 2: Intermediate, Track 3: Beginner

This personalization is the core of the learning experience — users never waste time on material they already know.
