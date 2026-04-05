import type { FastifyInstance } from "fastify";
import { getTopLeaderboard, getUserRank } from "../services/leaderboard.service";
import { db } from "../db/pool";

type Period = "daily" | "weekly" | "all_time";
type Scope = "global" | "system_design" | "ml_system_design" | "genai";

export async function leaderboardRoutes(fastify: FastifyInstance) {
  // GET /leaderboard?period=weekly&scope=global&limit=50
  fastify.get<{
    Querystring: { period?: string; scope?: string; limit?: string; userId?: string };
  }>("/leaderboard", async (request, reply) => {
    const period = (request.query.period ?? "weekly") as Period;
    const scope = (request.query.scope ?? "global") as Scope;
    const limit = Math.min(parseInt(request.query.limit ?? "50", 10), 100);
    const userId = request.query.userId;

    const entries = await getTopLeaderboard(fastify.redis, period, scope, limit);

    // Enrich with display names from DB
    if (entries.length > 0) {
      const userIds = entries.map((e) => e.userId);
      const { rows } = await db.query(
        `SELECT u.id, COALESCE(p.display_name, u.email) AS display_name, p.avatar_url
         FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id
         WHERE u.id = ANY($1::uuid[])`,
        [userIds]
      );
      const profileMap = new Map(rows.map((r) => [r.id, r]));

      for (const entry of entries) {
        const profile = profileMap.get(entry.userId);
        (entry as any).displayName = profile?.display_name ?? "Anonymous";
        (entry as any).avatarUrl = profile?.avatar_url ?? null;
      }
    }

    let currentUserRank = null;
    if (userId) {
      currentUserRank = await getUserRank(fastify.redis, userId, period, scope);
    }

    return { entries, currentUserRank, period, scope };
  });
}
