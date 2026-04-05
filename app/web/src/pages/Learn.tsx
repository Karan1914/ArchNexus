import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Clock } from "lucide-react";

const LEVEL_STYLE: Record<string, { bg: string; color: string }> = {
  beginner:     { bg: "rgba(0,184,148,0.15)",  color: "#00b894" },
  intermediate: { bg: "rgba(108,92,231,0.15)", color: "#6c5ce7" },
  advanced:     { bg: "rgba(253,121,168,0.15)",color: "#fd79a8" },
  expert:       { bg: "rgba(253,203,110,0.15)",color: "#fdcb6e" },
};

const TYPE_STYLE: Record<string, { bg: string; color: string }> = {
  lesson:    { bg: "rgba(9,132,227,0.15)",  color: "#0984e3" },
  problem:   { bg: "rgba(253,121,168,0.15)",color: "#fd79a8" },
  case_study:{ bg: "rgba(108,92,231,0.15)", color: "#6c5ce7" },
  quiz:      { bg: "rgba(0,184,148,0.15)",  color: "#00b894" },
};

interface Module {
  title: string;
  type: string;
  tags: string[];
  xp: number;
  minutes: number;
  cta: string;
  track: string;
  level: string;
}

const ALL_MODULES: Module[] = [
  // ── System Design ──────────────────────────────────────────────────────────
  // Beginner
  { track: "system_design", level: "beginner",     title: "🏗️ Distributed Systems Fundamentals",      type: "lesson",     tags: ["CAP theorem","consistency","replication","partitioning"],         xp: 200,  minutes: 12, cta: "12 lessons" },
  { track: "system_design", level: "beginner",     title: "🏗️ SQL vs NoSQL: When to Use Each",         type: "lesson",     tags: ["ACID","BASE","sharding","indexing"],                              xp: 200,  minutes: 10, cta: "10 lessons" },
  { track: "system_design", level: "beginner",     title: "Design a Key-Value Store",                  type: "problem",    tags: ["hashing","replication","consistency"],                            xp: 300,  minutes: 20, cta: "Practice problem" },
  { track: "system_design", level: "beginner",     title: "URL Shortener Architecture",                type: "case_study", tags: ["hashing","redirect","analytics"],                                xp: 150,  minutes: 8,  cta: "Case study" },
  // Intermediate
  { track: "system_design", level: "intermediate", title: "🏗️ Caching & Load Balancing at Scale",      type: "lesson",     tags: ["Redis","CDN","L4/L7 LB","consistent hashing"],                   xp: 400,  minutes: 10, cta: "10 lessons" },
  { track: "system_design", level: "intermediate", title: "🏗️ Message Queues & Event Streaming",       type: "lesson",     tags: ["Kafka","RabbitMQ","pub/sub","backpressure"],                      xp: 400,  minutes: 9,  cta: "9 lessons" },
  { track: "system_design", level: "intermediate", title: "Design Twitter's Timeline (Fanout)",        type: "problem",    tags: ["fanout","push/pull","cache","storage"],                           xp: 600,  minutes: 30, cta: "Practice problem" },
  { track: "system_design", level: "intermediate", title: "Uber's Real-time Ride Matching",            type: "case_study", tags: ["H3","geospatial","Redis","matching"],                             xp: 250,  minutes: 10, cta: "Case study" },
  // Advanced
  { track: "system_design", level: "advanced",     title: "🏗️ Database Sharding & Replication",        type: "lesson",     tags: ["sharding","CQRS","event sourcing","Cassandra"],                  xp: 800,  minutes: 15, cta: "15 lessons" },
  { track: "system_design", level: "advanced",     title: "🏗️ Distributed Consensus (Raft, Paxos)",    type: "lesson",     tags: ["Raft","leader election","log replication"],                       xp: 800,  minutes: 14, cta: "14 lessons" },
  { track: "system_design", level: "advanced",     title: "Design Google Drive",                       type: "problem",    tags: ["chunking","dedup","sync","conflict resolution"],                  xp: 1000, minutes: 45, cta: "Practice problem" },
  { track: "system_design", level: "advanced",     title: "Stripe's Payment Processing System",        type: "case_study", tags: ["idempotency","2PC","ledger","PCI"],                               xp: 400,  minutes: 12, cta: "Case study" },
  // Expert
  { track: "system_design", level: "expert",       title: "🏗️ Global Distributed Architecture",        type: "lesson",     tags: ["geo-routing","multi-region","disaster recovery"],                 xp: 1500, minutes: 18, cta: "18 lessons" },
  { track: "system_design", level: "expert",       title: "🏗️ Zero-downtime Deployments at Scale",     type: "lesson",     tags: ["blue-green","canary","feature flags","rollback"],                 xp: 1200, minutes: 12, cta: "12 lessons" },
  { track: "system_design", level: "expert",       title: "Design YouTube at 2.5B Users",              type: "problem",    tags: ["video pipeline","CDN","recommendations","upload"],                xp: 2000, minutes: 60, cta: "Practice problem" },
  { track: "system_design", level: "expert",       title: "Cloudflare's Global Network Architecture",  type: "case_study", tags: ["anycast","PoP","DDoS","edge compute"],                            xp: 600,  minutes: 15, cta: "Case study" },

  // ── ML System Design ───────────────────────────────────────────────────────
  // Beginner
  { track: "ml_system_design", level: "beginner",     title: "🧠 ML System Design Foundations",           type: "lesson",     tags: ["problem framing","data pipelines","feature stores"],             xp: 200,  minutes: 10, cta: "10 lessons" },
  { track: "ml_system_design", level: "beginner",     title: "🧠 Feature Engineering Fundamentals",        type: "lesson",     tags: ["transformations","embeddings","normalization"],                   xp: 200,  minutes: 8,  cta: "8 lessons" },
  { track: "ml_system_design", level: "beginner",     title: "Design a Simple Spam Classifier",            type: "problem",    tags: ["NLP","feature extraction","serving"],                             xp: 300,  minutes: 20, cta: "Practice problem" },
  { track: "ml_system_design", level: "beginner",     title: "Netflix's AB Testing Infrastructure",        type: "case_study", tags: ["experimentation","stats","rollout"],                               xp: 150,  minutes: 8,  cta: "Case study" },
  // Intermediate
  { track: "ml_system_design", level: "intermediate", title: "🧠 Recommendation Systems End-to-End",       type: "lesson",     tags: ["collaborative filtering","embeddings","two-tower"],              xp: 400,  minutes: 14, cta: "14 lessons" },
  { track: "ml_system_design", level: "intermediate", title: "🧠 Online vs Offline Feature Pipelines",      type: "lesson",     tags: ["Feast","Tecton","streaming features","consistency"],             xp: 400,  minutes: 11, cta: "11 lessons" },
  { track: "ml_system_design", level: "intermediate", title: "Design Netflix Recommendation Engine",        type: "problem",    tags: ["retrieval","ranking","A/B testing"],                              xp: 700,  minutes: 35, cta: "Practice problem" },
  { track: "ml_system_design", level: "intermediate", title: "TikTok's For You Page Algorithm",             type: "case_study", tags: ["cold start","engagement","diversity"],                             xp: 250,  minutes: 10, cta: "Case study" },
  // Advanced
  { track: "ml_system_design", level: "advanced",     title: "🧠 Real-time Fraud Detection Systems",        type: "lesson",     tags: ["streaming features","GBMs","ensemble","Kafka"],                  xp: 800,  minutes: 16, cta: "16 lessons" },
  { track: "ml_system_design", level: "advanced",     title: "🧠 Model Deployment & Serving Patterns",      type: "lesson",     tags: ["TorchServe","BentoML","canary","shadow mode"],                   xp: 800,  minutes: 13, cta: "13 lessons" },
  { track: "ml_system_design", level: "advanced",     title: "Fraud Detection at 1M tx/minute",             type: "problem",    tags: ["real-time scoring","graph features","rules engine"],              xp: 1000, minutes: 45, cta: "Practice problem" },
  { track: "ml_system_design", level: "advanced",     title: "Uber's Demand Forecasting System",            type: "case_study", tags: ["time series","spatial","pricing feedback"],                        xp: 400,  minutes: 12, cta: "Case study" },
  // Expert
  { track: "ml_system_design", level: "expert",       title: "🧠 Ads Ranking & Auction Systems",            type: "lesson",     tags: ["pCTR","pCVR","eCPM","calibration"],                               xp: 2000, minutes: 20, cta: "20 lessons" },
  { track: "ml_system_design", level: "expert",       title: "🧠 Multi-objective Optimization in ML Systems",type: "lesson",    tags: ["Pareto","scalarization","constraint optimization"],               xp: 1500, minutes: 16, cta: "16 lessons" },
  { track: "ml_system_design", level: "expert",       title: "Design Google's Ad Auction System",           type: "problem",    tags: ["second-price","quality score","pacing","budget"],                 xp: 2500, minutes: 60, cta: "Practice problem" },
  { track: "ml_system_design", level: "expert",       title: "Meta's News Feed Ranking at 3B Users",        type: "case_study", tags: ["multi-stage funnel","integrity","engagement"],                     xp: 600,  minutes: 15, cta: "Case study" },

  // ── GenAI Architecture ─────────────────────────────────────────────────────
  // Beginner
  { track: "genai", level: "beginner",     title: "✨ LLM Architecture Fundamentals",              type: "lesson",     tags: ["transformers","attention","tokenization","RLHF"],                xp: 300,  minutes: 12, cta: "12 lessons" },
  { track: "genai", level: "beginner",     title: "✨ Prompt Engineering & Context Windows",        type: "lesson",     tags: ["system prompts","few-shot","CoT","context limits"],              xp: 250,  minutes: 9,  cta: "9 lessons" },
  { track: "genai", level: "beginner",     title: "Design a Simple Chatbot with Memory",           type: "problem",    tags: ["session state","history management","streaming"],                xp: 400,  minutes: 20, cta: "Practice problem" },
  { track: "genai", level: "beginner",     title: "How ChatGPT's Conversation System Works",       type: "case_study", tags: ["KV cache","streaming","moderation"],                              xp: 200,  minutes: 8,  cta: "Case study" },
  // Intermediate
  { track: "genai", level: "intermediate", title: "✨ RAG Systems & Vector Databases",              type: "lesson",     tags: ["embeddings","Pinecone","chunking","retrieval"],                  xp: 500,  minutes: 11, cta: "11 lessons" },
  { track: "genai", level: "intermediate", title: "✨ Embedding Models & Similarity Search",        type: "lesson",     tags: ["HNSW","ANN","cosine similarity","dimensionality"],               xp: 400,  minutes: 10, cta: "10 lessons" },
  { track: "genai", level: "intermediate", title: "Design an Enterprise Document Q&A System",      type: "problem",    tags: ["chunking","reranking","faithfulness","guardrails"],              xp: 700,  minutes: 35, cta: "Practice problem" },
  { track: "genai", level: "intermediate", title: "Perplexity AI's Search Architecture",           type: "case_study", tags: ["web retrieval","reranking","grounding","freshness"],             xp: 300,  minutes: 10, cta: "Case study" },
  // Advanced
  { track: "genai", level: "advanced",     title: "✨ LLM Agent System Design",                    type: "lesson",     tags: ["tool use","memory","planning","guardrails"],                      xp: 1000, minutes: 13, cta: "13 lessons" },
  { track: "genai", level: "advanced",     title: "✨ LLM Inference Optimization",                 type: "lesson",     tags: ["KV cache","continuous batching","speculative decoding","quantization"], xp: 900, minutes: 14, cta: "14 lessons" },
  { track: "genai", level: "advanced",     title: "Design a Code Generation Copilot",              type: "problem",    tags: ["context retrieval","FIM","streaming","latency"],                 xp: 1200, minutes: 45, cta: "Practice problem" },
  { track: "genai", level: "advanced",     title: "GitHub Copilot's System Architecture",          type: "case_study", tags: ["FIM","context window","latency","IDE integration"],              xp: 500,  minutes: 12, cta: "Case study" },
  // Expert
  { track: "genai", level: "expert",       title: "✨ Multi-agent Orchestration at Scale",          type: "lesson",     tags: ["DAG execution","state machines","error recovery","parallelism"], xp: 1500, minutes: 16, cta: "16 lessons" },
  { track: "genai", level: "expert",       title: "✨ Fine-tuning & RLHF Infrastructure",           type: "lesson",     tags: ["SFT","reward model","PPO","DPO"],                                 xp: 1500, minutes: 18, cta: "18 lessons" },
  { track: "genai", level: "expert",       title: "Design OpenAI's Model Serving Infrastructure",  type: "problem",    tags: ["GPU clusters","load balancing","vLLM","autoscaling"],            xp: 2500, minutes: 60, cta: "Practice problem" },
  { track: "genai", level: "expert",       title: "Anthropic Claude's Safety Architecture",        type: "case_study", tags: ["constitutional AI","RLHF","red-teaming","eval"],                 xp: 600,  minutes: 15, cta: "Case study" },
];

const FILTERS = [
  { key: "all",              label: "All Tracks" },
  { key: "system_design",   label: "🏗️ System Design" },
  { key: "ml_system_design",label: "🧠 ML Systems" },
  { key: "genai",            label: "✨ GenAI" },
] as const;

type FilterKey = "all" | "system_design" | "ml_system_design" | "genai";

export function Learn() {
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<FilterKey>(
    (searchParams.get("track") as FilterKey) ?? "all"
  );

  const items = filter === "all"
    ? ALL_MODULES
    : ALL_MODULES.filter((m) => m.track === filter);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight mb-1">Curriculum</h1>
        <p className="text-sm" style={{ color: "#9898b0" }}>
          Structured learning across three tracks · 4 levels each · 48 total modules
        </p>
      </div>

      {/* Track filter */}
      <div className="flex gap-2 mb-8 flex-wrap">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className="px-4 py-2 rounded-lg text-sm font-semibold transition-all"
            style={{
              background: filter === key ? "#6c5ce7" : "#111118",
              color:      filter === key ? "#fff"    : "#9898b0",
              border:     filter === key ? "1px solid #6c5ce7" : "1px solid #2a2a3a",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 gap-4">
        {items.map((item) => {
          const typeStyle  = TYPE_STYLE[item.type]  ?? TYPE_STYLE.lesson;
          const levelStyle = LEVEL_STYLE[item.level] ?? LEVEL_STYLE.beginner;
          const isProb = item.type === "problem";
          return (
            <Link
              key={item.title}
              to={isProb ? `/ai-tutor` : `/learn/${encodeURIComponent(item.title)}`}
              className="rounded-xl p-5 transition-all group hover:-translate-y-0.5 relative overflow-hidden"
              style={{ background: "#111118", border: "1px solid #2a2a3a" }}
            >
              {/* Hover top accent */}
              <div
                className="absolute top-0 left-0 right-0 h-0.5 rounded-t-xl opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: `linear-gradient(90deg, ${typeStyle.color}, transparent)` }}
              />

              {/* Level + XP */}
              <div className="flex items-center justify-between mb-3">
                <span
                  className="px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide"
                  style={{ background: levelStyle.bg, color: levelStyle.color }}
                >
                  {item.level}
                </span>
                <span className="text-xs font-semibold font-mono" style={{ color: "#5a5a70" }}>
                  +{item.xp} XP
                </span>
              </div>

              {/* Title */}
              <p
                className="text-sm font-bold mb-3 leading-snug group-hover:text-white transition-colors"
                style={{ color: "#e8e8f0" }}
              >
                {item.title}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {item.tags.map((tag) => (
                  <span key={tag} className="text-xs px-2 py-0.5 rounded font-mono" style={{ background: "#22222f", color: "#5a5a70" }}>
                    {tag}
                  </span>
                ))}
              </div>

              {/* Footer */}
              <div className="flex items-center gap-2.5 text-xs">
                <span
                  className="px-2 py-0.5 rounded font-semibold capitalize"
                  style={{ background: typeStyle.bg, color: typeStyle.color }}
                >
                  {item.type.replace("_", " ")}
                </span>
                <span className="flex items-center gap-1" style={{ color: "#9898b0" }}>
                  <Clock className="w-3 h-3" /> {item.minutes}m
                </span>
                <span className="ml-auto text-xs font-medium" style={{ color: typeStyle.color }}>
                  ▶ {item.cta}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
