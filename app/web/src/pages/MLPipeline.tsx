import { useState } from "react";
import { Link } from "react-router-dom";

const STEPS = [
  {
    title: "Problem Framing",
    desc: "Define the ML task: classification, regression, ranking, generation. Set business objectives and success metrics.",
    detail: "→ pCTR as binary classification · loss: log-loss · metric: AUC-ROC, NDCG",
  },
  {
    title: "Data Pipeline",
    desc: "Batch + streaming ingestion. Raw events → feature tables. Data quality checks, schema validation, deduplication.",
    detail: "→ Kafka → Flink → Feature Store (Redis + S3) · Spark for batch",
  },
  {
    title: "Feature Engineering",
    desc: "User features, item features, cross features, temporal features. Online vs offline feature computation.",
    detail: "→ Feast / Tecton · point-in-time joins · feature versioning",
  },
  {
    title: "Model Training",
    desc: "Distributed training with data parallelism, hyperparameter tuning, experiment tracking.",
    detail: "→ PyTorch DDP · MLflow experiments · Optuna HPO · GPU clusters",
  },
  {
    title: "Evaluation & Validation",
    desc: "Offline eval with holdout sets, bias checks, slice analysis. Shadow scoring before promotion.",
    detail: "→ precision@k, recall@k, NDCG · fairness metrics · calibration",
  },
  {
    title: "Model Deployment",
    desc: "Blue-green deploys, canary rollouts, A/B testing infrastructure. Model registry and versioning.",
    detail: "→ TorchServe / Triton · BentoML · Docker + K8s · SageMaker",
  },
  {
    title: "Online Inference",
    desc: "Low-latency serving with model caching, batching, quantization. P99 < 20ms SLA.",
    detail: "→ INT8 quantization · dynamic batching · TensorRT · gRPC",
  },
  {
    title: "Monitoring & Drift Detection",
    desc: "Data drift, model performance drift, prediction drift. Real-time dashboards and alerting.",
    detail: "→ Evidently · Prometheus · Grafana · PagerDuty alerts",
  },
  {
    title: "Retraining Strategy",
    desc: "Scheduled retrain, trigger-based retrain on drift, continuous learning vs periodic batch retraining.",
    detail: "→ Airflow DAGs · champion/challenger · online learning for CTR",
  },
];

const PROBLEMS = [
  "Design Netflix-scale recommendation system",
  "Fraud detection at 1M tx/minute",
  "Ad ranking system at Google scale",
  "Demand forecasting for Uber",
];

const TRADEOFFS = [
  { label: "Batch vs Streaming", desc: "Freshness vs compute cost" },
  { label: "Accuracy vs Latency", desc: "Bigger model vs P99 SLA" },
  { label: "Explore vs Exploit", desc: "Bandit epsilon vs user experience" },
  { label: "Online vs Offline", desc: "Real-time learning vs stability" },
];

export function MLPipeline() {
  const [active, setActive] = useState(0);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight mb-1">ML System Design Pipeline</h1>
        <p className="text-sm" style={{ color: "#9898b0" }}>
          Click each step to explore the full implementation details
        </p>
      </div>

      <div className="grid gap-6" style={{ gridTemplateColumns: "1fr 1fr" }}>
        {/* Left: pipeline steps */}
        <div className="flex flex-col gap-2">
          {STEPS.map((step, i) => {
            const isActive = active === i;
            return (
              <button
                key={i}
                onClick={() => setActive(i)}
                className="flex items-start gap-3.5 rounded-xl p-4 text-left transition-all"
                style={{
                  background: isActive ? "rgba(0,206,201,0.05)" : "#111118",
                  border: isActive ? "1px solid #00cec9" : "1px solid #2a2a3a",
                }}
              >
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold font-mono flex-shrink-0 mt-0.5"
                  style={{
                    background: isActive ? "#00cec9" : "#22222f",
                    color: isActive ? "#0a0a0f" : "#9898b0",
                  }}
                >
                  {i + 1}
                </div>
                <div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "#e8e8f0" }}>
                    {step.title}
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: "#9898b0" }}>
                    {step.desc}
                  </p>
                  {isActive && (
                    <p className="text-xs mt-2 font-mono" style={{ color: "#00cec9" }}>
                      {step.detail}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: sidebar cards */}
        <div className="flex flex-col gap-4">
          {/* Example pipeline */}
          <div className="rounded-xl p-5" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#00cec9" }}>
              Example: Recommendation System Pipeline
            </p>
            <div className="text-sm leading-loose" style={{ color: "#9898b0" }}>
              <span style={{ color: "#e8e8f0", fontWeight: 600 }}>Scale:</span> 500M users · 10M items · 50B events/day<br />
              <span style={{ color: "#e8e8f0", fontWeight: 600 }}>Retrieval:</span> Two-tower DNN → ANN (FAISS) → top 500<br />
              <span style={{ color: "#e8e8f0", fontWeight: 600 }}>Ranking:</span> Gradient Boosted + DNN ensemble → top 50<br />
              <span style={{ color: "#e8e8f0", fontWeight: 600 }}>Serving:</span> &lt;20ms P99 · Redis cache · 99.99% uptime<br />
              <span style={{ color: "#e8e8f0", fontWeight: 600 }}>Retrain:</span> Daily batch · hourly for real-time features
            </div>
          </div>

          {/* Interview problems */}
          <div className="rounded-xl p-5" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#fdcb6e" }}>
              Interview Problems
            </p>
            <div className="flex flex-col gap-2">
              {PROBLEMS.map((p) => (
                <Link
                  key={p}
                  to="/ai-tutor"
                  className="text-sm px-3 py-2.5 rounded-lg transition-all hover:border-purple-500"
                  style={{ background: "#1a1a24", border: "1px solid #2a2a3a", color: "#e8e8f0" }}
                >
                  ▶ {p}
                </Link>
              ))}
            </div>
          </div>

          {/* Key tradeoffs */}
          <div className="rounded-xl p-5" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#fd79a8" }}>
              Key Tradeoffs
            </p>
            <div className="flex flex-col gap-2.5 text-sm" style={{ color: "#9898b0" }}>
              {TRADEOFFS.map(({ label, desc }) => (
                <div key={label}>
                  ⚖️ <span style={{ color: "#e8e8f0", fontWeight: 600 }}>{label}:</span> {desc}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
