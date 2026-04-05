const STACK = [
  {
    layer: "Frontend",
    dotColor: "#6c5ce7",
    items: ["React + Vite 5", "TypeScript", "Tailwind CSS", "TanStack Query", "Vercel Edge CDN"],
  },
  {
    layer: "Backend",
    dotColor: "#00cec9",
    items: ["Node.js + Fastify (core-api)", "Python + FastAPI (content, ai)", "gRPC + REST", "Docker + K8s", "Kong API Gateway"],
  },
  {
    layer: "Data Layer",
    dotColor: "#fd79a8",
    items: ["PostgreSQL (users/XP)", "Redis (cache/leaderboard)", "Pinecone (vectors)", "Kafka (streaming)", "S3 (content)"],
  },
  {
    layer: "ML / AI",
    dotColor: "#00b894",
    items: ["Claude API (AI tutor)", "Personalization DNN", "Pinecone (RAG)", "SageMaker", "MLflow registry"],
  },
  {
    layer: "Gamification",
    dotColor: "#fdcb6e",
    items: ["XP engine (Redis ZINCRBY)", "Leaderboard (sorted sets)", "SM-2 spaced repetition", "Streak + shield tracker", "Badge service"],
  },
  {
    layer: "Observability",
    dotColor: "#6c5ce7",
    items: ["Datadog APM", "Prometheus + Grafana", "Sentry (errors)", "OpenTelemetry", "PagerDuty alerts"],
  },
];

const ROADMAP = [
  {
    phase: "Phase 1 · Shipped",
    title: "MVP — Core Platform",
    desc: "System Design track, 50 case studies, quiz engine, user accounts, XP ledger",
    features: ["curriculum", "quizzes", "auth", "XP"],
    status: "done",
  },
  {
    phase: "Phase 2 · In Progress",
    title: "v1.0 — Gamification Engine",
    desc: "XP system, leaderboards, badges, streaks, daily challenges, ML & GenAI tracks",
    features: ["leaderboard", "streaks", "ML track", "GenAI track"],
    status: "current",
  },
  {
    phase: "Phase 3 · Q3 2026",
    title: "v2.0 — AI Tutor + Interview Sim",
    desc: "RAG-powered AI architecture tutor, timed interview simulator, boss challenges",
    features: ["AI tutor", "mock interviews", "boss challenges"],
    status: "upcoming",
  },
  {
    phase: "Phase 4 · Q1 2027",
    title: "Full Platform — Enterprise",
    desc: "Team accounts, custom curricula, company-branded bootcamps, live simulations",
    features: ["enterprise", "teams", "live sim"],
    status: "upcoming",
  },
];

const SCALE_CARDS = [
  {
    icon: "⚡",
    title: "Content Delivery",
    desc: "Lessons and diagrams served from Cloudflare edge at 300+ PoPs globally. Static assets cached aggressively via stale-while-revalidate.",
    stats: [{ n: "10ms", l: "P99 load", color: "#6c5ce7" }, { n: "99.99%", l: "uptime", color: "#00cec9" }],
  },
  {
    icon: "🎮",
    title: "Gamification Engine",
    desc: "XP updates and leaderboard rankings in Redis sorted sets. Streak tracking via Lua scripts. Badge grants via Kafka events → async worker.",
    stats: [{ n: "1M", l: "XP ops/sec", color: "#00b894" }, { n: "<5ms", l: "rank update", color: "#fdcb6e" }],
  },
  {
    icon: "🤖",
    title: "AI Tutor Serving",
    desc: "Claude API with request queuing, per-user rate limiting, response caching. Premium users get priority queue and longer context windows.",
    stats: [{ n: "50K", l: "sessions/hr", color: "#fd79a8" }, { n: "2s", l: "TTFT P50", color: "#6c5ce7" }],
  },
  {
    icon: "📊",
    title: "Analytics Pipeline",
    desc: "User events via Kafka → Flink for real-time processing → ClickHouse for analytics. Powers personalization model retrained every 6 hours.",
    stats: [{ n: "5B", l: "events/day", color: "#0984e3" }, { n: "6hr", l: "retrain cycle", color: "#00b894" }],
  },
];

const FREE_FEATURES = [
  { text: "System Design Track (Beginner)", yes: true },
  { text: "5 case studies per month", yes: true },
  { text: "Daily quiz (3 questions)", yes: true },
  { text: "Leaderboard access", yes: true },
  { text: "XP and badges", yes: true },
  { text: "ML & GenAI tracks", yes: false },
  { text: "Full case study library (200+)", yes: false },
  { text: "AI architecture tutor", yes: false },
  { text: "Mock interview simulator", yes: false },
  { text: "Live architecture simulations", yes: false },
];

const PREMIUM_FEATURES = [
  "All 3 tracks · All 4 levels",
  "200+ full case studies",
  "Unlimited daily challenges",
  "AI architecture tutor",
  "Mock interview simulator",
  "Live architecture challenges",
  "Boss challenge access",
  "Company-specific prep paths",
  "Certificate of completion",
  "Priority support",
];

function RoadmapDot({ status }: { status: string }) {
  if (status === "done") return <div className="w-3.5 h-3.5 rounded-full" style={{ background: "#00b894", border: "2px solid #0a0a0f" }} />;
  if (status === "current") return <div className="w-3.5 h-3.5 rounded-full" style={{ background: "#00cec9", border: "2px solid #0a0a0f", boxShadow: "0 0 0 4px rgba(0,206,201,0.2)" }} />;
  return <div className="w-3.5 h-3.5 rounded-full" style={{ background: "#6c5ce7", border: "2px solid #0a0a0f" }} />;
}

export function Platform() {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight mb-1">Platform Architecture</h1>
        <p className="text-sm" style={{ color: "#9898b0" }}>
          The tech stack powering ArchitectIQ at scale — built to handle 10M engineers
        </p>
      </div>

      {/* Stack + Roadmap */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        {/* Tech stack */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: "#5a5a70" }}>Tech Stack</h2>
          <div className="grid grid-cols-2 gap-3">
            {STACK.map((s) => (
              <div key={s.layer} className="p-4 rounded-xl" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
                <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5a5a70" }}>{s.layer}</p>
                <div className="space-y-1.5">
                  {s.items.map((item) => (
                    <div key={item} className="flex items-center gap-2 text-sm">
                      <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: s.dotColor }} />
                      <span style={{ color: "#9898b0" }}>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Roadmap */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: "#5a5a70" }}>Build Roadmap</h2>
          <div className="rounded-2xl p-6" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
            <div className="relative pl-8">
              {/* Vertical line */}
              <div className="absolute left-[5px] top-0 bottom-4 w-0.5" style={{ background: "linear-gradient(to bottom, #6c5ce7, #00cec9, #fd79a8, transparent)" }} />

              <div className="space-y-7">
                {ROADMAP.map((item) => (
                  <div key={item.title} className="relative">
                    <div className="absolute -left-[27px] top-1">
                      <RoadmapDot status={item.status} />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#5a5a70" }}>{item.phase}</p>
                    <p className="text-sm font-bold mb-1" style={{ color: "#e8e8f0" }}>{item.title}</p>
                    <p className="text-xs leading-relaxed mb-2" style={{ color: "#9898b0" }}>{item.desc}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.features.map((f) => (
                        <span key={f} className="text-xs px-2 py-0.5 rounded font-mono" style={{ background: "#1a1a24", color: "#5a5a70", border: "1px solid #2a2a3a" }}>
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scalability */}
      <h2 className="text-xl font-extrabold tracking-tight mb-4">Scalability: 10M Engineers</h2>
      <div className="grid grid-cols-2 gap-4 mb-10">
        {SCALE_CARDS.map((c) => (
          <div key={c.title} className="p-5 rounded-xl" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">{c.icon}</span>
              <h3 className="text-sm font-bold" style={{ color: "#e8e8f0" }}>{c.title}</h3>
            </div>
            <p className="text-sm leading-relaxed mb-4" style={{ color: "#9898b0" }}>{c.desc}</p>
            <div className="flex gap-6">
              {c.stats.map((s) => (
                <div key={s.l}>
                  <div className="text-xl font-extrabold font-mono" style={{ color: s.color }}>{s.n}</div>
                  <div className="text-xs" style={{ color: "#5a5a70" }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Pricing */}
      <h2 className="text-xl font-extrabold tracking-tight mb-4">Pricing</h2>
      <div className="grid grid-cols-2 gap-5 max-w-3xl">
        {/* Free */}
        <div className="p-7 rounded-2xl" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#5a5a70" }}>Free Tier</p>
          <div className="text-4xl font-extrabold tracking-tight mb-0.5">$0</div>
          <p className="text-sm mb-6" style={{ color: "#9898b0" }}>forever · no credit card</p>
          <ul className="space-y-2.5 mb-6">
            {FREE_FEATURES.map((f) => (
              <li key={f.text} className="flex items-center gap-2.5 text-sm" style={{ color: f.yes ? "#e8e8f0" : "#5a5a70" }}>
                <div className="w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-xs"
                  style={{ background: f.yes ? "rgba(0,184,148,0.2)" : "#1a1a24", border: `1px solid ${f.yes ? "#00b894" : "#2a2a3a"}`, color: f.yes ? "#00b894" : "transparent" }}>
                  {f.yes ? "✓" : ""}
                </div>
                {f.text}
              </li>
            ))}
          </ul>
          <button
            className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:opacity-90"
            style={{ background: "transparent", border: "1px solid #3a3a50", color: "#e8e8f0" }}
          >
            Get Started Free
          </button>
        </div>

        {/* Premium */}
        <div className="p-7 rounded-2xl relative overflow-hidden" style={{ background: "#111118", border: "1px solid #6c5ce7" }}>
          {/* Most Popular ribbon */}
          <div className="absolute top-4 right-[-30px] text-xs font-bold tracking-widest uppercase px-10 py-1.5 rotate-45"
            style={{ background: "#6c5ce7", color: "#fff" }}>
            Most Popular
          </div>

          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#6c5ce7" }}>Premium</p>
          <div className="text-4xl font-extrabold tracking-tight mb-0.5">$29</div>
          <p className="text-sm mb-6" style={{ color: "#9898b0" }}>per month · cancel anytime</p>
          <ul className="space-y-2.5 mb-6">
            {PREMIUM_FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: "#e8e8f0" }}>
                <div className="w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-xs"
                  style={{ background: "rgba(0,184,148,0.2)", border: "1px solid #00b894", color: "#00b894" }}>
                  ✓
                </div>
                {f}
              </li>
            ))}
          </ul>
          <button
            className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:opacity-90"
            style={{ background: "#6c5ce7", color: "#fff" }}
          >
            Start 7-Day Free Trial →
          </button>
        </div>
      </div>
    </div>
  );
}
