import type { FastifyInstance } from "fastify";
import { useStreakShield } from "../services/streak.service";

export async function streakRoutes(fastify: FastifyInstance) {
  // POST /users/:id/streak-shield/use
  fastify.post<{ Params: { id: string } }>(
    "/users/:id/streak-shield/use",
    async (request, reply) => {
      const { id } = request.params;
      const success = await useStreakShield(id);
      if (!success) {
        return reply.status(400).send({ error: "No streak shields remaining" });
      }
      return { ok: true, message: "Streak shield used — streak preserved" };
    }
  );
}
