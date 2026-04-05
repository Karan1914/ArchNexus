import { Zap, Flame, Target, Clock, ChevronRight } from "lucide-react";

const mockUser = { firstName: "there" };
import { Link } from "react-router-dom";
import { useUserProgress } from "../hooks/useUserProgress";
import { useDailyPlan } from "../hooks/useDailyPlan";

const TRACKS = [
  {
    key: "system_design",
    label: "System Design",
    icon: "🏗️",
    accentFrom: "#6c5ce7",
    accentTo: "#0984e3",
    desc: "Distributed systems, databases, caching, and architectural patterns used at Netflix, Uber, and Amazon.",
    levels: ["Beginner", "Intermediate", "Advanced", "Expert"],
    completedLevels: 1,
  },
  {
    key: "ml_system_design",
    label: "ML System Design",
    icon: "🧠",
    accentFrom: "#00cec9",
    accentTo: "#00b894",
    desc: "End-to-end ML pipelines — feature stores, training, deployment, monitoring, and retraining at scale.",
    levels: ["Beginner", "Intermediate", "Advanced", "Expert"],
    completedLevels: 0,
  },
  {
    key: "genai",
    label: "Generative AI Design",
    icon: "✨",
    accentFrom: "#fd79a8",
    accentTo: "#e17055",
    desc: "LLM architectures, RAG systems, AI agents, vector databases, and the full stack behind modern AI.",
    levels: ["Beginner", "Intermediate", "Advanced", "Expert"],
    completedLevels: 0,
  },
] as const;

const WHY_CARDS = [
  {
    icon: "🎯",
    title: "Real Company Architectures",
    desc: "Full breakdowns of Netflix, Meta, Uber, Amazon, and OpenAI systems — not textbook theory",
  },
  {
    icon: "🎮",
    title: "Gamified Learning Loop",
    desc: "XP, streaks, leaderboards, badges — designed by behavioral scientists to build lasting habits",
  },
  {
    icon: "🤖",
    title: "AI Architecture Tutor",
    desc: "Get real-time feedback on your designs, ask 'why?' and get senior-engineer-level explanations",
  },
  {
    icon: "⏱️",
    title: "Timed Interview Simulations",
    desc: "Design Twitter's timeline in 45 minutes under real interview pressure, get scored and ranked",
  },
];

const GLOBAL_STATS = [
  { v: "3", label: "Learning Tracks", color: "#6c5ce7" },
  { v: "200+", label: "Architecture Case Studies", color: "#00cec9" },
  { v: "50K+", label: "Engineers Trained", color: "#fd79a8" },
  { v: "94%", label: "Interview Pass Rate", color: "#fdcb6e" },
];

const TYPE_META: Record<string, { label: string; colorBg: string; colorText: string }> = {
  lesson:    { label: "Lesson",     colorBg: "rgba(9,132,227,0.15)",  colorText: "#0984e3" },
  case_study:{ label: "Case Study", colorBg: "rgba(108,92,231,0.15)", colorText: "#6c5ce7" },
  problem:   { label: "Problem",    colorBg: "rgba(253,121,168,0.15)",colorText: "#fd79a8" },
  quiz:      { label: "Quiz",       colorBg: "rgba(0,184,148,0.15)",  colorText: "#00b894" },
};

export function Dashboard() {
  const user = mockUser;
  const { data: progress, isLoading: progressLoading } = useUserProgress();
  const { data: daily, isLoading: dailyLoading } = useDailyPlan();
  const firstName = user?.firstName ?? "there";

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Hero */}
      <div className="text-center py-10 mb-2">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold mb-5 tracking-widest uppercase"
          style={{ background: "rgba(108,92,231,0.15)", border: "1px solid rgba(108,92,231,0.3)", color: "#6c5ce7" }}>
          🚀 The #1 System Design Platform
        </div>
        <h1 className="text-5xl font-extrabold tracking-tighter mb-4 leading-tight">
          Master{" "}
          <span style={{ background: "linear-gradient(135deg, #6c5ce7, #00cec9, #fd79a8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
            System Design
          </span>
          <br />Like Top Engineers
        </h1>
        <p className="text-lg mb-7 max-w-xl mx-auto leading-relaxed" style={{ color: "#9898b0" }}>
          The only platform that teaches System Design, ML System Design, and GenAI Architecture the way top companies actually build them — with real case studies, gamified challenges, and AI tutoring.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link to="/learn"
            className="px-7 py-3.5 rounded-xl text-sm font-bold transition-all hover:opacity-90"
            style={{ background: "#6c5ce7", color: "#fff" }}>
            Start Learning Free →
          </Link>
          <Link to="/platform"
            className="px-7 py-3.5 rounded-xl text-sm font-semibold transition-all hover:opacity-80"
            style={{ background: "transparent", border: "1px solid #3a3a50", color: "#e8e8f0" }}>
            View Platform Architecture
          </Link>
        </div>
      </div>

      {/* Global stats */}
      <div className="grid grid-cols-4 gap-4 mb-10">
        {GLOBAL_STATS.map((s) => (
          <div key={s.label} className="rounded-xl p-5 text-center" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
            <div className="text-3xl font-extrabold tracking-tight mb-1" style={{ color: s.color }}>{s.v}</div>
            <div className="text-xs" style={{ color: "#9898b0" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Personal stats (if logged in / API available) */}
      {(progress || progressLoading) && (
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold tracking-tight">Your Stats</h2>
          </div>
          {progressLoading ? (
            <div className="grid grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-20 rounded-xl animate-pulse" style={{ background: "#111118", border: "1px solid #2a2a3a" }} />
              ))}
            </div>
          ) : progress ? (
            <div className="grid grid-cols-4 gap-4">
              <StatCard icon={<Zap className="w-4 h-4" style={{ color: "#fdcb6e" }} />} label="Total XP" value={progress.totalXP.toLocaleString()} valueColor="#fdcb6e" />
              <StatCard icon={<Flame className="w-4 h-4" style={{ color: "#e17055" }} />} label="Streak" value={`${progress.streak.currentStreak} days`} valueColor={progress.streak.atRisk ? "#e17055" : "#e8e8f0"} />
              <StatCard icon={<Target className="w-4 h-4" style={{ color: "#6c5ce7" }} />} label="Shields" value={`${progress.streak.shieldsRemaining} left`} valueColor="#e8e8f0" />
              <StatCard icon={<Clock className="w-4 h-4" style={{ color: "#00b894" }} />} label="Today" value={daily ? `${daily.total_estimated_minutes} min` : "—"} valueColor="#e8e8f0" />
            </div>
          ) : null}
        </section>
      )}

      {/* Daily plan */}
      {(daily || dailyLoading) && (
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold tracking-tight">Today's Training</h2>
            {daily && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "rgba(108,92,231,0.15)", color: "#6c5ce7" }}>
                +{daily.total_xp_available} XP available
              </span>
            )}
          </div>
          {dailyLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: "#111118", border: "1px solid #2a2a3a" }} />)}
            </div>
          ) : daily ? (
            <div className="space-y-2.5">
              {daily.concept && <DailyItem type="lesson" title={daily.concept.title} xp={daily.concept.xp_reward} minutes={daily.concept.estimated_minutes} href={`/learn/${daily.concept.id}`} />}
              {daily.architecture_breakdown && <DailyItem type="case_study" title={daily.architecture_breakdown.title} xp={daily.architecture_breakdown.xp_reward} minutes={daily.architecture_breakdown.estimated_minutes} href={`/learn/${daily.architecture_breakdown.id}`} />}
              {daily.system_design_problem && <DailyItem type="problem" title={daily.system_design_problem.title} xp={daily.system_design_problem.xp_reward} minutes={daily.system_design_problem.estimated_minutes} href={`/ai-tutor/${daily.system_design_problem.id}`} />}
              {daily.quiz_questions.length > 0 && <DailyItem type="quiz" title={`${daily.quiz_questions.length} quiz questions`} xp={daily.quiz_questions.reduce((s, q) => s + q.xp_reward, 0)} minutes={daily.quiz_questions.length * 2} href="/learn/quiz" />}
            </div>
          ) : null}
        </section>
      )}

      {/* Three tracks */}
      <section className="mb-10">
        <h2 className="text-lg font-bold tracking-tight mb-1">Three Tracks. One Platform.</h2>
        <p className="text-sm mb-5" style={{ color: "#9898b0" }}>From distributed systems fundamentals to cutting-edge GenAI architectures</p>
        <div className="grid grid-cols-3 gap-4">
          {TRACKS.map((track) => (
            <Link
              key={track.key}
              to={`/learn?track=${track.key}`}
              className="rounded-2xl p-5 transition-all hover:-translate-y-0.5 group relative overflow-hidden"
              style={{ background: "#111118", border: "1px solid #2a2a3a" }}
            >
              <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                style={{ background: `linear-gradient(90deg, ${track.accentFrom}, ${track.accentTo})` }} />
              <div className="text-3xl mb-3">{track.icon}</div>
              <p className="text-base font-bold mb-2 tracking-tight">{track.label}</p>
              <p className="text-xs mb-4 leading-relaxed" style={{ color: "#9898b0" }}>{track.desc}</p>
              <div className="flex flex-wrap gap-1.5">
                {track.levels.map((level, i) => (
                  <span
                    key={level}
                    className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{
                      background: i < track.completedLevels ? "rgba(0,184,148,0.15)" : i === track.completedLevels ? "rgba(108,92,231,0.15)" : "transparent",
                      color: i < track.completedLevels ? "#00b894" : i === track.completedLevels ? "#6c5ce7" : "#5a5a70",
                      border: i < track.completedLevels ? "1px solid rgba(0,184,148,0.4)" : i === track.completedLevels ? "1px solid rgba(108,92,231,0.4)" : "1px solid #2a2a3a",
                    }}
                  >
                    {level}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Why section */}
      <section>
        <h2 className="text-lg font-bold tracking-tight mb-1">Why Engineers Choose ArchitectIQ</h2>
        <p className="text-sm mb-5" style={{ color: "#9898b0" }}>We don't just teach concepts — we simulate the real decision-making process</p>
        <div className="grid grid-cols-2 gap-4">
          {WHY_CARDS.map((c) => (
            <div key={c.title} className="flex gap-4 items-start p-5 rounded-xl" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
              <div className="text-2xl flex-shrink-0">{c.icon}</div>
              <div>
                <p className="text-sm font-bold mb-1.5">{c.title}</p>
                <p className="text-xs leading-relaxed" style={{ color: "#9898b0" }}>{c.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon, label, value, valueColor }: { icon: React.ReactNode; label: string; value: string; valueColor: string }) {
  return (
    <div className="rounded-xl p-4" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
      <div className="flex items-center gap-2 mb-3">{icon}<span className="text-xs font-medium" style={{ color: "#9898b0" }}>{label}</span></div>
      <p className="text-2xl font-extrabold tracking-tight" style={{ color: valueColor }}>{value}</p>
    </div>
  );
}

function DailyItem({ type, title, xp, minutes, href }: { type: string; title: string; xp: number; minutes: number; href: string }) {
  const meta = TYPE_META[type] ?? TYPE_META.lesson;
  return (
    <Link to={href} className="flex items-center justify-between rounded-xl p-4 transition-all group hover:-translate-x-0.5" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
      <div className="flex items-center gap-3">
        <span className="px-2 py-0.5 rounded text-xs font-semibold" style={{ background: meta.colorBg, color: meta.colorText }}>{meta.label}</span>
        <span className="text-sm font-medium" style={{ color: "#e8e8f0" }}>{title}</span>
      </div>
      <div className="flex items-center gap-4 text-xs flex-shrink-0">
        <span style={{ color: "#9898b0" }}>{minutes} min</span>
        <span className="font-semibold font-mono" style={{ color: "#fdcb6e" }}>+{xp} XP</span>
        <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: "#6c5ce7" }} />
      </div>
    </Link>
  );
}
