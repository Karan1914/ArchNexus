import { useState } from "react";

const CASES = [
  {
    id: "netflix",
    company: "Netflix",
    title: "Personalized Recommendation System",
    metrics: [
      { v: "260M", l: "subscribers", color: "#6c5ce7" },
      { v: "1B+", l: "req/day", color: "#00cec9" },
    ],
    desc: "Two-tower retrieval → gradient-boosted ranking → contextual post-processing. Personalized thumbnails via A/B at scale.",
    stack: ["Flink", "Kafka", "Cassandra", "TensorFlow", "S3"],
    accentColor: "#6c5ce7",
    detail: {
      overview: "Netflix's recommendation system handles 260M subscribers and influences 80% of content watched. The system runs in two main phases: candidate generation and ranking.",
      architecture: [
        { label: "Retrieval", text: "Two-tower DNN generates user and item embeddings. ANN search (FAISS) retrieves top 500 candidates from 200M+ items in <20ms." },
        { label: "Ranking", text: "Gradient-boosted trees + deep network ensemble re-ranks 500 candidates. Features: user history, item metadata, context (device, time), social signals." },
        { label: "Post-processing", text: "Business rules, diversity constraints, freshness boosts. Personalized thumbnails via a separate A/B framework at 100M+ impressions/day." },
        { label: "Serving", text: "Predictions pre-computed for top 1M users. Real-time for tail. Redis cache for hot items. P99 < 100ms." },
      ],
      tradeoffs: ["Freshness vs compute: batch daily vs real-time streaming", "Explore vs exploit: 10% random slots for discovery", "Personalization vs diversity: prevent filter bubbles"],
    },
  },
  {
    id: "uber",
    company: "Uber",
    title: "Real-time Ride Matching System",
    metrics: [
      { v: "5M", l: "trips/day", color: "#00b894" },
      { v: "<1s", l: "match latency", color: "#fdcb6e" },
    ],
    desc: "Geohash-based spatial indexing, supply/demand prediction with ML, dynamic surge pricing as a closed-loop system.",
    stack: ["Go", "Cadence", "Redis", "H3", "Kafka"],
    accentColor: "#00cec9",
    detail: {
      overview: "Uber's matching system connects 5M+ daily trips with sub-second latency across 70+ countries. The core challenge is real-time geospatial indexing at massive scale.",
      architecture: [
        { label: "Spatial Index", text: "H3 hexagonal hierarchical grid partitions Earth into cells. Drivers broadcast location every 4s. Redis GeoSearch answers 'find drivers within 2km' in microseconds." },
        { label: "Matching Engine", text: "Stable matching algorithm considers ETA, driver rating, trip type. Runs every 5 seconds. Handles 100K concurrent matches during peak." },
        { label: "Surge Pricing", text: "Real-time supply/demand ratio per H3 cell. ML model predicts demand 15 min out. Surge = closed-loop controller adjusting supply to meet demand." },
        { label: "Dispatch", text: "Cadence workflow orchestrates the match → accept → trip lifecycle. Automatic retry on driver rejection. Circuit breakers prevent cascading failures." },
      ],
      tradeoffs: ["Optimality vs latency: greedy match in <1s vs optimal in 5s", "Global vs local pricing: per-city surge vs per-neighborhood", "Acceptance rate vs ETA: nearby driver vs highly-rated driver"],
    },
  },
  {
    id: "meta",
    company: "Meta",
    title: "News Feed Ranking System",
    metrics: [
      { v: "3B", l: "daily users", color: "#0984e3" },
      { v: "100ms", l: "P99 latency", color: "#fd79a8" },
    ],
    desc: "Multi-stage funnel: candidate generation → lightweight ranker → heavy ranker → policy filters → contextual blending.",
    stack: ["PyTorch", "TAO", "Scuba", "Hive", "Presto"],
    accentColor: "#fd79a8",
    detail: {
      overview: "Meta's Feed ranking serves 3B users with a multi-stage funnel that narrows 500B potential stories down to ~100 shown per user, all within 100ms P99.",
      architecture: [
        { label: "Candidate Generation", text: "Multiple retrieval sources: social graph edges, pages followed, ads, groups. Graph neural network on TAO (Meta's social graph DB) retrieves ~10K candidates." },
        { label: "Lightweight Ranker", text: "Logistic regression on cheap features reduces 10K → 500. Features: engagement history, account health, content type. Runs in <10ms." },
        { label: "Heavy Ranker", text: "Deep neural net with 100B+ parameters. User, content, and interaction features. Predicts pLike, pComment, pShare, pLongView. Runs on GPU in 50ms." },
        { label: "Policy Filters", text: "Integrity (misinformation), diversity (not 3 consecutive posts from same friend), freshness boosts, ad insertion logic, legal compliance." },
      ],
      tradeoffs: ["Engagement vs wellbeing: optimizing for time-well-spent, not just clicks", "Relevance vs diversity: avoiding echo chambers", "Freshness vs quality: breaking news vs verified content"],
    },
  },
  {
    id: "amazon",
    company: "Amazon",
    title: "Product Recommendation Engine",
    metrics: [
      { v: "35%", l: "revenue from recs", color: "#fdcb6e" },
      { v: "300M", l: "products", color: "#00b894" },
    ],
    desc: "Item-to-item collaborative filtering, session-based real-time signals, multi-armed bandit for exploration.",
    stack: ["DynamoDB", "SageMaker", "Kinesis", "ElasticSearch"],
    accentColor: "#fdcb6e",
    detail: {
      overview: "Amazon's recommendation engine drives 35% of all revenue. The original item-to-item collaborative filtering algorithm was invented here. Now it's a multi-model ensemble.",
      architecture: [
        { label: "Item-to-Item CF", text: "Pre-computes item similarity offline on purchase co-occurrence. 'Customers who bought X also bought Y.' Updated daily on Spark. Scales to 300M products." },
        { label: "Session-based", text: "Real-time signals from current browse session via Kinesis. Sequence model (Transformer) predicts next item. Sub-100ms via ElasticSearch + Redis." },
        { label: "Personalization", text: "User embeddings from long-term purchase history. Two-tower DNN retrieves top-K from ANN index. Cold-start via demographic + category affinity." },
        { label: "Multi-armed Bandit", text: "10% traffic uses epsilon-greedy exploration. Contextual bandits for new product discovery. A/B test scaffolding for 1000+ simultaneous experiments." },
      ],
      tradeoffs: ["GMV vs relevance: recommended margin items vs most relevant", "Exploration vs exploitation: new products vs known converters", "Personalization vs privacy: less data = worse recommendations"],
    },
  },
  {
    id: "youtube",
    company: "YouTube",
    title: "Video Recommendation Engine",
    metrics: [
      { v: "800M", l: "videos", color: "#6c5ce7" },
      { v: "70%", l: "watch from recs", color: "#00cec9" },
    ],
    desc: "Deep neural network retrieval (serving millions), followed by a ranking DNN optimizing for watch-time weighted satisfaction.",
    stack: ["TensorFlow", "Bigtable", "Spanner", "Pub/Sub"],
    accentColor: "#00cec9",
    detail: {
      overview: "YouTube recommendations drive 70% of watch time. The famous 2016 DNN paper introduced the two-stage architecture now used industry-wide: candidate generation + ranking.",
      architecture: [
        { label: "Candidate Generation", text: "User history embedded via average pooling of watched video embeddings. DNN maps to video embedding space. Nearest neighbor search retrieves 100s from 800M videos." },
        { label: "Ranking DNN", text: "Hundreds of features: video age, impressions, likes, comments, watch % completion. Weighted logistic regression for different engagement signals." },
        { label: "Satisfaction Model", text: "Optimizes 'watch time weighted satisfaction' — not raw clicks. Survey-based satisfaction labels train a satisfaction DNN separate from engagement." },
        { label: "Post-Ranker", text: "Freshness injection for trending videos, diversity of creators/topics, safe search, demonetized content filtering, sitelinks." },
      ],
      tradeoffs: ["Watch time vs satisfaction: longer watch ≠ happier user", "Subscriptions vs discovery: fan vs new audience content", "Engagement vs creator ecosystem: recommended = creator revenue"],
    },
  },
  {
    id: "openai",
    company: "OpenAI",
    title: "ChatGPT Serving Architecture",
    metrics: [
      { v: "100M", l: "daily users", color: "#fd79a8" },
      { v: "~50ms", l: "first token", color: "#fdcb6e" },
    ],
    desc: "Transformer inference with KV-cache, continuous batching, speculative decoding, and global load balancing across GPU clusters.",
    stack: ["CUDA", "Triton", "vLLM", "Kubernetes", "Azure"],
    accentColor: "#e17055",
    detail: {
      overview: "ChatGPT serves 100M+ daily users with ~50ms time-to-first-token. The key challenge: GPU inference is memory-bound and slow — so every optimization matters.",
      architecture: [
        { label: "KV Cache", text: "Caches attention keys and values for previous tokens. Eliminates recomputing the full sequence on each decode step. 80% reduction in FLOPs for long contexts." },
        { label: "Continuous Batching", text: "vLLM-style batching: new requests join mid-flight. GPU never idle waiting for a full batch. 3-10x throughput vs naive batching." },
        { label: "Speculative Decoding", text: "Small 'draft' model generates 5-10 tokens, large model verifies in parallel. 2-3x speedup with zero quality loss. Used for common completions." },
        { label: "Global Load Balancing", text: "Requests routed to GPU cluster by latency + load. Long context requests get dedicated pool (more VRAM needed). Azure regions for data residency." },
      ],
      tradeoffs: ["Batch size vs latency: larger batch = more throughput, worse TTFT", "Model quality vs serving cost: GPT-4 vs GPT-3.5 Turbo for routing", "KV cache size vs context length: more VRAM = longer conversations"],
    },
  },
];

export function CaseStudies() {
  const [expanded, setExpanded] = useState<string | null>(null);
  const expandedCase = CASES.find(c => c.id === expanded);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight mb-1">System Design Case Studies</h1>
        <p className="text-sm" style={{ color: "#9898b0" }}>
          Full architectural breakdowns of how top companies actually build their systems
        </p>
      </div>

      {/* Case study grid */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {CASES.map((c) => (
          <div
            key={c.id}
            onClick={() => setExpanded(expanded === c.id ? null : c.id)}
            className="rounded-2xl overflow-hidden cursor-pointer transition-all hover:-translate-y-0.5 group"
            style={{
              background: "#111118",
              border: `1px solid ${expanded === c.id ? c.accentColor : "#2a2a3a"}`,
            }}
          >
            {/* Top accent */}
            <div className="h-0.5" style={{ background: c.accentColor }} />

            <div className="p-5">
              <p className="text-xs font-bold tracking-widest uppercase mb-1.5" style={{ color: "#5a5a70" }}>
                {c.company}
              </p>
              <p className="text-sm font-bold mb-4 leading-snug" style={{ color: "#e8e8f0" }}>
                {c.title}
              </p>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                {c.metrics.map((m) => (
                  <div key={m.l} className="text-center py-2.5 rounded-lg" style={{ background: "#1a1a24" }}>
                    <div className="text-lg font-extrabold font-mono leading-none mb-1" style={{ color: m.color }}>
                      {m.v}
                    </div>
                    <div className="text-xs" style={{ color: "#9898b0" }}>{m.l}</div>
                  </div>
                ))}
              </div>

              <p className="text-xs leading-relaxed mb-4" style={{ color: "#9898b0" }}>{c.desc}</p>

              {/* Tech stack */}
              <div className="flex flex-wrap gap-1.5">
                {c.stack.map((t) => (
                  <span key={t} className="text-xs px-2 py-0.5 rounded font-mono" style={{ background: "#22222f", color: "#5a5a70" }}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Expanded detail */}
      {expandedCase && (
        <div className="rounded-2xl p-7 mt-2 transition-all" style={{ background: "#111118", border: `1px solid ${expandedCase.accentColor}` }}>
          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: expandedCase.accentColor }}>
                {expandedCase.company}
              </p>
              <h2 className="text-xl font-extrabold tracking-tight">{expandedCase.title}</h2>
            </div>
            <button
              onClick={() => setExpanded(null)}
              className="text-xs px-3 py-1.5 rounded-lg font-semibold transition-all"
              style={{ background: "#1a1a24", color: "#9898b0", border: "1px solid #2a2a3a" }}
            >
              Close
            </button>
          </div>

          <p className="text-sm leading-relaxed mb-6" style={{ color: "#9898b0" }}>{expandedCase.detail.overview}</p>

          {/* Architecture layers */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {expandedCase.detail.architecture.map((layer) => (
              <div key={layer.label} className="p-4 rounded-xl" style={{ background: "#1a1a24", border: "1px solid #2a2a3a" }}>
                <p className="text-xs font-bold mb-1.5" style={{ color: expandedCase.accentColor }}>{layer.label}</p>
                <p className="text-xs leading-relaxed" style={{ color: "#9898b0" }}>{layer.text}</p>
              </div>
            ))}
          </div>

          {/* Tradeoffs */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5a5a70" }}>Key Tradeoffs</p>
            <div className="flex flex-wrap gap-2">
              {expandedCase.detail.tradeoffs.map((t) => (
                <div key={t} className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg" style={{ background: "#1a1a24", color: "#9898b0", border: "1px solid #2a2a3a" }}>
                  <span style={{ color: expandedCase.accentColor }}>⚖️</span> {t}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
