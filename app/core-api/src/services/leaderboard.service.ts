import type { FastifyRedis } from "@fastify/redis";

const TTL = 15 * 60; // 15 minutes

type Period = "daily" | "weekly" | "all_time";
type Scope = "global" | "system_design" | "ml_system_design" | "genai";

function leaderboardKey(period: Period, scope: Scope): string {
  return `leaderboard:${scope}:${period}`;
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  xp: number;
  rank: number;
  avatarUrl?: string;
}

/**
 * Add or update a user's XP in the Redis sorted set.
 * Called after every XP grant.
 */
export async function updateLeaderboard(
  redis: FastifyRedis,
  userId: string,
  xpDelta: number,
  scope: Scope = "global"
): Promise<void> {
  const periods: Period[] = ["daily", "weekly", "all_time"];
  const pipeline = redis.pipeline();
  for (const period of periods) {
    const key = leaderboardKey(period, scope);
    pipeline.zincrby(key, xpDelta, userId);
    pipeline.expire(key, TTL);
  }
  await pipeline.exec();
}

/**
 * Fetch top N entries from the leaderboard.
 * Falls back to an empty array if the key doesn't exist yet.
 */
export async function getTopLeaderboard(
  redis: FastifyRedis,
  period: Period,
  scope: Scope,
  limit = 50
): Promise<{ userId: string; xp: number; rank: number }[]> {
  const key = leaderboardKey(period, scope);
  const results = await redis.zrevrangebyscore(key, "+inf", "-inf", "WITHSCORES", "LIMIT", 0, limit);

  const entries: { userId: string; xp: number; rank: number }[] = [];
  for (let i = 0; i < results.length; i += 2) {
    entries.push({
      userId: results[i],
      xp: parseFloat(results[i + 1]),
      rank: entries.length + 1,
    });
  }
  return entries;
}

export async function getUserRank(
  redis: FastifyRedis,
  userId: string,
  period: Period,
  scope: Scope
): Promise<{ rank: number; xp: number } | null> {
  const key = leaderboardKey(period, scope);
  const [rank, score] = await Promise.all([
    redis.zrevrank(key, userId),
    redis.zscore(key, userId),
  ]);

  if (rank === null) return null;
  return { rank: rank + 1, xp: parseFloat(score ?? "0") };
}
