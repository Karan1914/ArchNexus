import type { FastifyInstance } from "fastify";
import { db } from "../db/pool";
import { getUserXP, getXPHistory, grantXP } from "../services/xp.service";
import { getStreak } from "../services/streak.service";
import { updateLeaderboard } from "../services/leaderboard.service";
import { z } from "zod";

const XPGrantSchema = z.object({
  amount: z.number().int().positive().max(10_000),
  source: z.enum(["quiz", "lesson", "case_study", "ai_eval", "streak_bonus", "badge"]),
  contentId: z.string().uuid().optional(),
});

export async function userRoutes(fastify: FastifyInstance) {
  // GET /users/:id/progress
  fastify.get<{ Params: { id: string } }>(
    "/users/:id/progress",
    async (request, reply) => {
      const { id } = request.params;

      const [{ rows: userRows }, totalXP, streak] = await Promise.all([
        db.query(
          `SELECT u.id, u.email, u.plan_tier, u.created_at,
                  p.display_name, p.company, p.role, p.avatar_url
           FROM users u
           LEFT JOIN user_profiles p ON p.user_id = u.id
           WHERE u.id = $1`,
          [id]
        ),
        getUserXP(id),
        getStreak(id),
      ]);

      if (userRows.length === 0) return reply.status(404).send({ error: "User not found" });

      const { rows: progressRows } = await db.query(
        `SELECT c.track, c.level, c.type,
                COUNT(*) FILTER (WHERE ucp.status = 'completed') AS completed,
                COUNT(*) AS total
         FROM content_items c
         LEFT JOIN user_content_progress ucp ON ucp.content_id = c.id AND ucp.user_id = $1
         GROUP BY c.track, c.level, c.type`,
        [id]
      );

      return {
        user: userRows[0],
        totalXP,
        streak,
        progress: progressRows,
      };
    }
  );

  // POST /users/:id/xp
  fastify.post<{ Params: { id: string }; Body: unknown }>(
    "/users/:id/xp",
    async (request, reply) => {
      const { id } = request.params;
      const parsed = XPGrantSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const { amount, source, contentId } = parsed.data;
      const { totalXP } = await grantXP({ userId: id, amount, source, contentId });

      // Update Redis leaderboard (fire and forget)
      updateLeaderboard(fastify.redis, id, amount).catch(console.error);

      return { ok: true, totalXP, granted: amount };
    }
  );

  // GET /users/:id/streak
  fastify.get<{ Params: { id: string } }>(
    "/users/:id/streak",
    async (request, reply) => {
      const { id } = request.params;
      const streak = await getStreak(id);
      return streak;
    }
  );

  // GET /users/:id/xp/history
  fastify.get<{ Params: { id: string }; Querystring: { limit?: string } }>(
    "/users/:id/xp/history",
    async (request, reply) => {
      const { id } = request.params;
      const limit = parseInt(request.query.limit ?? "20", 10);
      const history = await getXPHistory(id, Math.min(limit, 100));
      return { history };
    }
  );
}
