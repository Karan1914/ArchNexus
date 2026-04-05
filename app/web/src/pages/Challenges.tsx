import { useState } from "react";

const DAILY_CHALLENGES = [
  {
    difficulty: "Easy",
    xp: 100,
    title: "Explain consistent hashing in 3 minutes",
    time: "3 min",
    type: "Concept",
    diffColor: "#00b894",
    diffBg: "rgba(0,184,148,0.15)",
  },
  {
    difficulty: "Medium",
    xp: 400,
    title: "Design a URL shortener (bit.ly) handling 100K req/sec",
    time: "20 min",
    type: "System Design",
    diffColor: "#fdcb6e",
    diffBg: "rgba(253,203,110,0.15)",
  },
  {
    difficulty: "Hard",
    xp: 1200,
    title: "Debug this ML pipeline: model accuracy dropped 8% after deploy",
    time: "30 min",
    type: "ML Systems",
    diffColor: "#fd79a8",
    diffBg: "rgba(253,121,168,0.15)",
  },
];

const BADGES = [
  { icon: "🚀", name: "First Design", earned: true },
  { icon: "🔥", name: "7-Day Streak", earned: true },
  { icon: "🧠", name: "ML Master", earned: true },
  { icon: "⚡", name: "Speed Runner", earned: true },
  { icon: "👑", name: "Boss Slayer", earned: false },
  { icon: "🌐", name: "Distributed", earned: false },
  { icon: "✨", name: "GenAI Pro", earned: false },
  { icon: "🏆", name: "Top 1%", earned: false },
];

const LEADERBOARD = [
  { rank: 1, name: "Sarah Chen", xp: 42800, streak: 45 },
  { rank: 2, name: "Arjun Patel", xp: 39200, streak: 38 },
  { rank: 3, name: "Marcus Liu", xp: 35100, streak: 31 },
  { rank: 4, name: "Elena Vargas", xp: 28400, streak: 22 },
  { rank: 5, name: "James Wu", xp: 24900, streak: 19 },
];

const RANK_ICON: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export function Challenges() {
  const [startedChallenge, setStartedChallenge] = useState<number | null>(null);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight mb-1">Challenges & Gamification</h1>
        <p className="text-sm" style={{ color: "#9898b0" }}>
          Level up your architecture skills with daily missions and boss challenges
        </p>
      </div>

      {/* Boss Challenge Banner */}
      <div
        className="flex items-center gap-6 p-6 rounded-2xl mb-7"
        style={{ background: "rgba(108,92,231,0.1)", border: "1px solid rgba(108,92,231,0.4)" }}
      >
        <div className="text-4xl flex-shrink-0">👑</div>
        <div className="flex-1">
          <div className="text-xs font-bold tracking-widest uppercase mb-1.5" style={{ color: "#6c5ce7" }}>
            Boss Challenge · Weekly
          </div>
          <h2 className="text-lg font-extrabold tracking-tight mb-1.5">
            Design Twitter's Timeline at 500M Users
          </h2>
          <p className="text-sm" style={{ color: "#9898b0" }}>
            45 minutes · Cover: storage, fanout, caching, ranking, real-time delivery · Score against 2,847 engineers this week
          </p>
        </div>
        <div className="text-center flex-shrink-0">
          <div className="text-3xl font-extrabold font-mono mb-0.5" style={{ color: "#fdcb6e" }}>+5000</div>
          <div className="text-xs mb-3" style={{ color: "#5a5a70" }}>XP reward</div>
          <button
            className="px-5 py-2.5 rounded-lg text-sm font-bold transition-all hover:opacity-90"
            style={{ background: "#6c5ce7", color: "#fff" }}
          >
            Accept Challenge
          </button>
        </div>
      </div>

      {/* 3-col grid */}
      <div className="grid grid-cols-3 gap-5">
        {/* Today's Challenges */}
        <div className="rounded-2xl p-5" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
          <h3 className="text-sm font-bold mb-4">Today's Challenges</h3>
          <div className="space-y-3">
            {DAILY_CHALLENGES.map((c, i) => (
              <div
                key={i}
                className="p-4 rounded-xl cursor-pointer transition-all hover:border-opacity-60"
                style={{ background: "#1a1a24", border: "1px solid #2a2a3a" }}
                onClick={() => setStartedChallenge(startedChallenge === i ? null : i)}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ background: c.diffBg, color: c.diffColor }}>
                    {c.difficulty}
                  </span>
                  <span className="text-xs font-bold font-mono" style={{ color: "#fdcb6e" }}>+{c.xp} XP</span>
                </div>
                <p className="text-sm font-semibold mb-2 leading-snug" style={{ color: "#e8e8f0" }}>{c.title}</p>
                <div className="flex gap-4 text-xs" style={{ color: "#5a5a70" }}>
                  <span>⏱ {c.time}</span>
                  <span>📊 {c.type}</span>
                </div>
                {startedChallenge === i && (
                  <button
                    className="mt-3 w-full py-2 rounded-lg text-xs font-bold transition-all"
                    style={{ background: "#6c5ce7", color: "#fff" }}
                  >
                    Start Challenge →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Progress + Badges */}
        <div className="rounded-2xl p-5" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
          <h3 className="text-sm font-bold mb-4">Your Progress · Level 12</h3>

          {/* XP bar */}
          <div className="flex justify-between text-xs mb-1.5" style={{ color: "#9898b0" }}>
            <span>Level 12 — Architect</span>
            <span className="font-mono" style={{ color: "#fdcb6e" }}>4,820 / 6,000 XP</span>
          </div>
          <div className="h-2 rounded-full mb-5" style={{ background: "#22222f" }}>
            <div
              className="h-full rounded-full"
              style={{ width: "80%", background: "linear-gradient(90deg, #6c5ce7, #00cec9)" }}
            />
          </div>

          <h4 className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5a5a70" }}>Badges</h4>
          <div className="grid grid-cols-4 gap-2">
            {BADGES.map((b) => (
              <div
                key={b.name}
                className="flex flex-col items-center p-2.5 rounded-xl text-center transition-all"
                style={{
                  background: "#1a1a24",
                  border: "1px solid #2a2a3a",
                  opacity: b.earned ? 1 : 0.35,
                }}
              >
                <span className="text-2xl block mb-1.5">{b.icon}</span>
                <span className="text-xs leading-tight" style={{ color: "#9898b0" }}>{b.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Mini Leaderboard */}
        <div className="rounded-2xl p-5" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
          <h3 className="text-sm font-bold mb-4">🏆 Global Leaderboard</h3>
          <div className="space-y-0">
            {LEADERBOARD.map((entry) => (
              <div
                key={entry.rank}
                className="flex items-center gap-3 py-2.5"
                style={{ borderBottom: "1px solid #1a1a24" }}
              >
                <div className="w-6 text-center flex-shrink-0">
                  {RANK_ICON[entry.rank] ? (
                    <span className="text-base">{RANK_ICON[entry.rank]}</span>
                  ) : (
                    <span className="text-xs font-bold font-mono" style={{ color: "#5a5a70" }}>{entry.rank}</span>
                  )}
                </div>
                <p className="flex-1 text-sm font-medium" style={{ color: "#e8e8f0" }}>{entry.name}</p>
                <span className="text-xs font-bold font-mono" style={{ color: "#fdcb6e" }}>
                  {entry.xp.toLocaleString()}
                </span>
                <span className="text-xs" style={{ color: "#e17055" }}>🔥{entry.streak}</span>
              </div>
            ))}
          </div>

          {/* You row */}
          <div className="mt-3 p-3 rounded-xl" style={{ background: "rgba(108,92,231,0.1)", border: "1px solid rgba(108,92,231,0.3)" }}>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold font-mono w-6 text-center" style={{ color: "#6c5ce7" }}>247</span>
              <p className="flex-1 text-sm font-semibold" style={{ color: "#6c5ce7" }}>You</p>
              <span className="text-xs font-bold font-mono" style={{ color: "#fdcb6e" }}>4,820</span>
              <span className="text-xs" style={{ color: "#e17055" }}>🔥12</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
