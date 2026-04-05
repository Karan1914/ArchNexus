import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";

const mockUser = { id: "preview-user" };
import { coreApi } from "../lib/api";
import type { LeaderboardEntry } from "../types";

type Period = "daily" | "weekly" | "all_time";

const PERIODS: { key: Period; label: string }[] = [
  { key: "daily", label: "Today" },
  { key: "weekly", label: "This Week" },
  { key: "all_time", label: "All Time" },
];

const RANK_STYLE: Record<number, { icon: string; color: string }> = {
  1: { icon: "🥇", color: "#fdcb6e" },
  2: { icon: "🥈", color: "#9898b0" },
  3: { icon: "🥉", color: "#e17055" },
};

export function Leaderboard() {
  const user = mockUser;
  const [period, setPeriod] = useState<Period>("weekly");

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", period],
    queryFn: async () => {
      const { data } = await coreApi.get(`/leaderboard?period=${period}&userId=${user?.id}`);
      return data as { entries: LeaderboardEntry[]; currentUserRank: { rank: number; xp: number } | null };
    },
    staleTime: 60_000,
  });

  return (
    <div className="p-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-7">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "rgba(253,203,110,0.15)", border: "1px solid rgba(253,203,110,0.3)" }}>
          <Trophy className="w-5 h-5" style={{ color: "#fdcb6e" }} />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Leaderboard</h1>
          <p className="text-xs" style={{ color: "#9898b0" }}>Top engineers this week</p>
        </div>
      </div>

      {/* Period tabs */}
      <div className="flex gap-2 mb-6 p-1 rounded-xl" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
        {PERIODS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setPeriod(key)}
            className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
            style={{
              background: period === key ? "#6c5ce7" : "transparent",
              color: period === key ? "#fff" : "#9898b0",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Current user rank */}
      {data?.currentUserRank && (
        <div className="mb-5 p-4 rounded-xl flex justify-between items-center"
          style={{ background: "rgba(108,92,231,0.1)", border: "1px solid rgba(108,92,231,0.3)" }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: "linear-gradient(135deg, #6c5ce7, #fd79a8)" }}>
              Y
            </div>
            <span className="text-sm font-semibold" style={{ color: "#9898b0" }}>Your rank</span>
          </div>
          <div className="text-right">
            <span className="text-xl font-extrabold font-mono tracking-tight" style={{ color: "#e8e8f0" }}>
              #{data.currentUserRank.rank}
            </span>
            <span className="text-sm font-semibold font-mono ml-2" style={{ color: "#fdcb6e" }}>
              {data.currentUserRank.xp.toLocaleString()} XP
            </span>
          </div>
        </div>
      )}

      {/* Board */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: "#111118", border: "1px solid #2a2a3a" }} />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {(data?.entries ?? []).map((entry) => {
            const rankMeta = RANK_STYLE[entry.rank];
            const isMe = entry.userId === user?.id;

            return (
              <div
                key={entry.userId}
                className="flex items-center gap-4 px-4 py-3 rounded-xl transition-all"
                style={{
                  background: isMe ? "rgba(108,92,231,0.1)" : "#111118",
                  border: isMe ? "1px solid rgba(108,92,231,0.3)" : "1px solid #2a2a3a",
                }}
              >
                {/* Rank */}
                <div className="w-8 text-center flex-shrink-0">
                  {rankMeta ? (
                    <span className="text-lg">{rankMeta.icon}</span>
                  ) : (
                    <span className="text-sm font-bold font-mono" style={{ color: "#5a5a70" }}>#{entry.rank}</span>
                  )}
                </div>

                {/* Avatar */}
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{ background: rankMeta ? `${rankMeta.color}25` : "#1a1a24", color: rankMeta ? rankMeta.color : "#9898b0" }}>
                  {entry.displayName[0]?.toUpperCase()}
                </div>

                {/* Name */}
                <p className="flex-1 text-sm font-semibold" style={{ color: isMe ? "#e8e8f0" : "#e8e8f0" }}>
                  {entry.displayName}
                  {isMe && <span className="ml-2 text-xs font-normal" style={{ color: "#6c5ce7" }}>you</span>}
                </p>

                {/* XP */}
                <span className="text-sm font-bold font-mono" style={{ color: "#fdcb6e" }}>
                  {entry.xp.toLocaleString()} XP
                </span>
              </div>
            );
          })}

          {data?.entries.length === 0 && (
            <div className="text-center py-16 rounded-xl" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
              <div className="text-3xl mb-3">🏆</div>
              <p className="text-sm" style={{ color: "#5a5a70" }}>No activity yet for this period. Be the first!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
