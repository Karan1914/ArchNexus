import { useState } from "react";

const FLOW_STEPS = [
  {
    icon: "💬",
    label: "User Query",
    sublabel: "Input",
    detail: {
      title: "User Query — Input Layer",
      body: "The user's raw natural language query enters the system. At scale, this layer handles rate limiting, authentication, conversation context management, and query validation. Session context (previous turns) is attached here. The system decides: is this a RAG query, a tool-use query, or a pure generation query?",
    },
  },
  {
    icon: "🔄",
    label: "Query Rewrite",
    sublabel: "Preprocess",
    detail: {
      title: "Query Rewrite — Preprocessing",
      body: "Ambiguous or short queries are expanded using an LLM. Hypothetical Document Embedding (HyDE) generates a synthetic answer to improve retrieval. Conversation history is summarized and merged. Multi-hop queries are decomposed into sub-queries for parallel retrieval.",
    },
  },
  {
    icon: "📐",
    label: "Embed",
    sublabel: "Embedding",
    detail: {
      title: "Embedding — Dense Representation",
      body: "The rewritten query is passed through an embedding model (e.g. text-embedding-3-large) to produce a dense vector (3072d). Sparse embeddings (BM25) may also be computed for hybrid search. The embedding model should match the one used to index your corpus.",
    },
  },
  {
    icon: "🔍",
    label: "Vector Search",
    sublabel: "Retrieval",
    detail: {
      title: "Vector Search — ANN Retrieval",
      body: "The query vector is searched against the vector index using Approximate Nearest Neighbor (ANN) algorithms like HNSW. Top-k candidates (k=100–500) are retrieved. Hybrid search combines dense + sparse scores. Metadata filters (date, source, tenant) are applied at this layer.",
    },
  },
  {
    icon: "📋",
    label: "Rerank",
    sublabel: "Filter",
    detail: {
      title: "Reranking — Cross-encoder Scoring",
      body: "A cross-encoder model (e.g. Cohere Rerank, bge-reranker) scores each candidate against the query more precisely than the bi-encoder used in retrieval. This narrows 100–500 candidates to the top 5–20 most relevant chunks. Adds ~50ms latency but significantly improves faithfulness.",
    },
  },
  {
    icon: "🤖",
    label: "LLM Generate",
    sublabel: "Generation",
    detail: {
      title: "LLM Generation — Grounded Response",
      body: "Retrieved chunks are injected into the prompt context. The LLM generates a response grounded in the retrieved documents. System prompt instructs the model to cite sources and refuse if evidence is insufficient. Streaming (SSE) is used for low time-to-first-token. Temperature is kept low (0–0.3) for factual tasks.",
    },
  },
  {
    icon: "🛡️",
    label: "Guardrails",
    sublabel: "Safety",
    detail: {
      title: "Guardrails — Output Validation",
      body: "Output is screened for hallucinations (RAGAS faithfulness score), PII leakage, toxicity (Llama-Guard), and prompt injection echoes. Hallucination detection compares generated claims against retrieved context. Responses that fail safety checks are blocked or flagged for human review.",
    },
  },
  {
    icon: "✅",
    label: "Response",
    sublabel: "Output",
    detail: {
      title: "Response — Delivery & Observability",
      body: "The validated response is streamed to the client. Latency, token usage, retrieval scores, and guardrail decisions are logged for observability. Feedback signals (thumbs up/down, follow-up questions) are collected for future fine-tuning and retrieval quality improvement.",
    },
  },
];

const AGENT_LAYERS = [
  {
    label: "User Interface",
    nodes: ["Chat UI", "API Gateway", "Session Manager"],
    color: "#6c5ce7",
    bg: "rgba(108,92,231,0.1)",
    connector: "→",
  },
  {
    label: "Orchestration",
    nodes: ["LLM Planner", "Tool Router", "Memory Manager"],
    color: "#00cec9",
    bg: "rgba(0,206,201,0.1)",
    connector: "⟷",
  },
  {
    label: "Tools & Retrieval",
    nodes: ["Web Search", "Code Exec", "Vector DB", "APIs/DB"],
    color: "#fdcb6e",
    bg: "rgba(253,203,110,0.1)",
    connector: "|",
  },
  {
    label: "Inference",
    nodes: ["LLM Cluster (H100s)", "Guardrails", "Response Stream"],
    color: "#6c5ce7",
    bg: "rgba(108,92,231,0.1)",
    connector: "→",
  },
];

const INFO_CARDS = [
  {
    title: "Vector Database Design",
    color: "#6c5ce7",
    rows: [
      ["Chunking", "512 tokens, 50% overlap"],
      ["Embeddings", "text-embedding-3-large (3072d)"],
      ["Index", "HNSW (ef=200, M=16)"],
      ["DB", "Pinecone / Weaviate / pgvector"],
      ["Latency", "<10ms ANN search"],
    ],
  },
  {
    title: "LLM Inference Optimization",
    color: "#00cec9",
    rows: [
      ["KV Cache", "Reduce recomputation by 80%"],
      ["Batching", "Continuous batching with vLLM"],
      ["Quantization", "INT8 / AWQ for throughput"],
      ["Speculative", "Draft model → target model"],
      ["Throughput", "3–10x improvement"],
    ],
  },
  {
    title: "Guardrails & Evaluation",
    color: "#fd79a8",
    rows: [
      ["Input", "Prompt injection detection"],
      ["PII", "Named entity redaction"],
      ["Output", "Hallucination scoring"],
      ["Faithfulness", "RAGAS evaluation"],
      ["Toxicity", "Llama-Guard classifier"],
    ],
  },
];

export function GenAI() {
  const [activeFlow, setActiveFlow] = useState(0);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight mb-1">Generative AI System Design</h1>
        <p className="text-sm" style={{ color: "#9898b0" }}>
          Full architecture of production GenAI systems — from RAG to LLM agents
        </p>
      </div>

      {/* RAG Flow diagram */}
      <div className="rounded-xl p-6 mb-6" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
        <p className="text-xs font-bold uppercase tracking-widest mb-5" style={{ color: "#5a5a70" }}>
          RAG System Architecture — Click each component
        </p>

        {/* Flow nodes */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 0, marginBottom: 20 }}>
          {FLOW_STEPS.map((step, i) => {
            const isActive = activeFlow === i;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 72 }}>
                  <button
                    onClick={() => setActiveFlow(i)}
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 12,
                      border: isActive ? "1px solid #00cec9" : "1px solid #3a3a50",
                      background: isActive ? "rgba(0,206,201,0.1)" : "#1a1a24",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                      cursor: "pointer",
                      padding: 0,
                      margin: 0,
                      outline: "none",
                      transition: "all 0.2s",
                      boxSizing: "border-box",
                    }}
                  >
                    <span style={{ fontSize: 18, lineHeight: 1, display: "block" }}>{step.icon}</span>
                    <span style={{
                      fontSize: 10,
                      lineHeight: 1.2,
                      color: isActive ? "#00cec9" : "#9898b0",
                      textAlign: "center",
                      display: "block",
                      maxWidth: 56,
                    }}>
                      {step.label}
                    </span>
                  </button>
                  <span style={{ fontSize: 10, color: "#5a5a70", marginTop: 6, display: "block" }}>{step.sublabel}</span>
                </div>
                {i < FLOW_STEPS.length - 1 && (
                  <div style={{ width: 12, height: 1, flexShrink: 0, background: "#3a3a50", marginBottom: 20 }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Detail panel */}
        <div className="rounded-lg p-4 text-sm leading-relaxed" style={{ background: "#1a1a24", minHeight: 72, color: "#9898b0" }}>
          <strong className="block mb-1.5 text-sm" style={{ color: "#e8e8f0" }}>
            {FLOW_STEPS[activeFlow].detail.title}
          </strong>
          {FLOW_STEPS[activeFlow].detail.body}
        </div>
      </div>

      {/* Info cards row */}
      <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
        {INFO_CARDS.map(({ title, color, rows }) => (
          <div key={title} className="rounded-xl p-5" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color }}>
              {title}
            </p>
            <div className="text-xs leading-loose" style={{ color: "#9898b0" }}>
              {rows.map(([k, v]) => (
                <div key={k}>
                  <span style={{ color: "#e8e8f0", fontWeight: 600 }}>{k}:</span> {v}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* LLM Agent Architecture */}
      <div className="rounded-xl p-6" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
        <p className="text-sm font-bold mb-5" style={{ color: "#e8e8f0" }}>LLM Agent Architecture</p>
        <div className="flex flex-col gap-4">
          {AGENT_LAYERS.map(({ label, nodes, color, bg, connector }) => (
            <div key={label}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "#5a5a70" }}>{label}</span>
                <div className="flex-1 h-px" style={{ background: "#2a2a3a" }} />
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                {nodes.map((node, ni) => (
                  <div key={node} className="flex items-center gap-3">
                    <div
                      className="px-4 py-2.5 rounded-lg text-sm font-medium"
                      style={{ border: `1px solid ${color}55`, background: bg, color }}
                    >
                      {node}
                    </div>
                    {ni < nodes.length - 1 && (
                      <span className="text-lg" style={{ color: "#3a3a50" }}>{connector}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
